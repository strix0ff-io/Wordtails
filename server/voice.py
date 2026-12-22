# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at https://mozilla.org/MPL/2.0/.

"""Speaks with the Piper voices in data/voice. Reads one JSON request per line, answers the same way."""
import base64, io, json, os, sys, wave

from piper_tts import PiperVoice, SynthesisConfig

# The app writes UTF-8, whatever this system uses elsewhere.
sys.stdin.reconfigure(encoding="utf-8")

folder = sys.argv[1]
loaded = {}

for line in sys.stdin:
    request = json.loads(line)
    try:
        name = request["voice"]
        if name not in loaded:
            # One voice takes about 100 MB, and words rarely come in two languages at a time.
            loaded.clear()
            loaded[name] = PiperVoice.load(os.path.join(folder, name + ".onnx"))
        voice = loaded[name]
        # A little slower than speech, the way a word is said to somebody who is learning it.
        chunks = list(voice.synthesize(request["text"], SynthesisConfig(length_scale=1.15)))
        out = io.BytesIO()
        with wave.open(out, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(voice.config.sample_rate)
            for c in chunks:
                w.writeframes(c.audio_int16_bytes)
        answer = {"id": request["id"], "wav": base64.b64encode(out.getvalue()).decode()}
    except Exception as e:
        answer = {"id": request["id"], "error": str(e)[:200]}
    print(json.dumps(answer), flush=True)
