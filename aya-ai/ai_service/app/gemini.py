"""Gemini REST adapters for the existing embedding and structured-chat contracts."""
import json
import math
import time
import httpx
from .clients import UpstreamError
from .config import EMBEDDING_DIMENSIONS

BASE = "https://generativelanguage.googleapis.com/v1beta/models"

class _Gemini:
    def __init__(self, api_key, model, client=None, retries=2, sleep=time.sleep):
        self.model = model.removeprefix("models/")
        self._headers = {"x-goog-api-key": api_key, "Content-Type": "application/json"}
        self._client = client or httpx.Client(timeout=60.0)
        self._retries = retries
        self._sleep = sleep

    def _post(self, operation, body):
        status = None
        for attempt in range(self._retries + 1):
            try:
                response = self._client.post(f"{BASE}/{self.model}:{operation}", json=body,
                                             headers=self._headers, timeout=60.0)
                status = response.status_code
            except httpx.TimeoutException:
                response, status = None, None
            except httpx.HTTPError as exc:
                raise UpstreamError("gemini", None, type(exc).__name__) from None
            if status == 200:
                try:
                    data = response.json()
                    if not isinstance(data, dict):
                        raise ValueError("expected object")
                    return data
                except ValueError:
                    raise UpstreamError("gemini", 200, "invalid JSON") from None
            if attempt == self._retries or (status is not None and status != 429 and status < 500):
                break
            self._sleep(2 ** attempt)
        raise UpstreamError("gemini", status)

class GeminiEmbedder(_Gemini):
    def __init__(self, api_key, model, client=None, *, task_type="RETRIEVAL_QUERY", **kwargs):
        super().__init__(api_key, model, client, **kwargs)
        self._task_type = task_type

    def embed(self, texts):
        cleaned = [" ".join(t.split()) for t in texts]
        if not cleaned or any(not t for t in cleaned):
            raise ValueError("embed() needs non-empty texts")
        vectors = []
        for start in range(0, len(cleaned), 16):
            batch = cleaned[start:start + 16]
            requests = [{"model": f"models/{self.model}", "content": {"parts": [{"text": t}]},
                         "taskType": self._task_type, "outputDimensionality": EMBEDDING_DIMENSIONS} for t in batch]
            if len(batch) == 1:
                items = [self._post("embedContent", requests[0]).get("embedding")]
            else:
                items = self._post("batchEmbedContents", {"requests": requests}).get("embeddings", [])
            try:
                if len(items) != len(batch):
                    raise ValueError("count")
                for item in items:
                    v = [float(x) for x in item["values"]]
                    norm = math.sqrt(sum(x*x for x in v))
                    if len(v) != EMBEDDING_DIMENSIONS or not math.isfinite(norm) or norm == 0:
                        raise ValueError("size or norm")
                    vectors.append([x/norm for x in v])
            except (KeyError, ValueError, TypeError, OverflowError):
                raise UpstreamError("gemini", 200, "unexpected embedding shape") from None
        return vectors

class GeminiChat(_Gemini):
    def complete_json(self, system, user, schema_name, schema):
        body = {"systemInstruction": {"parts": [{"text": system}]},
                "contents": [{"role": "user", "parts": [{"text": user}]}],
                "generationConfig": {"responseMimeType": "application/json",
                                     "responseJsonSchema": schema, "maxOutputTokens": 2048}}
        response = self._post("generateContent", body)
        try:
            candidate = response["candidates"][0]
            if candidate.get("finishReason") != "STOP":
                raise ValueError("incomplete answer")
            text = "".join(part.get("text", "") for part in candidate["content"]["parts"] if not part.get("thought"))
            data = json.loads(text)
            if not isinstance(data, dict):
                raise ValueError("expected object")
            return data
        except (KeyError, IndexError, ValueError, TypeError):
            raise UpstreamError("gemini-chat", 200, "unusable response") from None
