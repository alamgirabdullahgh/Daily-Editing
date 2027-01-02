# কাজের খাতা
ধাপ ১ (হয়েছে): index.html — ফ্রেম→ছবি ZIP, ভিডিও কাটা/গতি/ফিল্টার/মিউট, অডিও বের করা, অডিও কাটা/ভলিউম/ফেড/উল্টো, ছবি সম্পাদনা।
APK: .github/workflows/build-apk.yml → Releases; আপডেট কোড daily-ruqyah থেকে কপি (native/, updater.js)। সাইনিং কী: repo secrets KEYSTORE_B64, KS_PASS।
ধাপ ২ (হয়েছে): ভিডিও জোড়া, অডিও জোড়া ও মিশ্রণ, ব্রাউজার পারলে MP4 (না পারলে WebM)।
ধাপ ৩ (হয়েছে): Daily OCR ধাঁচের UI, নিজস্ব লোগো, প্রগ্রেস বার, MP3, ছবির গ্রিড, লিংক থেকে ভিডিও।
ধাপ ৪: ওসিআরের হুবহু ধাঁচে এক-পর্দার বিন্যাস; অ্যাপে YouTube/Facebook লিংক (youtubedl-android 0.18.1)। ফোনে পরীক্ষা বাকি।
বাকি: ভিডিওতে লেখা ও সাবটাইটেল, ঘোরানো/ক্রপ; অডিওর নয়েজ কমানো; ছবির লেয়ার, টেনে ক্রপ, আনডু, ব্যাকগ্রাউন্ড মোছা; টাইমলাইন।
ধাপ ৫: ওসিআর-ধাঁচের একটিই হোম পর্দা; ফাইল অনুযায়ী ৩টি ইংরেজি বাটন; Reset; বাকি সেটিং ⚙️ অপশনে। কথা→লেখা: Whisper (transformers.js, ফোনেই) — ফোনে পরীক্ষা বাকি।
Step 5 (2026-12-31): one home screen like Daily OCR, all-English UI, 3 buttons that change with video/image/audio, Reset, speech-to-text (Whisper on device). Tested in desktop Chromium except speech-to-text; phone test pending.
Speech-to-text (2026-12-31): whisper base/small write Bengali in Urdu or Devanagari script (tested with TTS audio). Only large-v3-turbo wrote Bengali (encoder q4 + decoder q8, ~870 MB). Not yet tested on the phone.
2026-12-31: owner approved online speech-to-text. Replaced on-device Whisper with Gemini (gemini-flash-latest); user's own API key kept only on the phone, never in the repo. Tested with a mocked server only.
2026-12-31: transcription tries gemini-transcribe-1 first (free: 300 requests/day per Google's rate-limit page), then gemini-flash-lite-latest. Mock-tested only.
2026-12-31: owner rejected the API-key approach (not unlimited). Removed Gemini; back to on-device Whisper (v1.0.11 code). Do not re-add an API key system.
Step 6 (2027-01-02): speech-to-text is now TinyASR (Apache-2.0, assets/tinyasr/, asr.js) with tinylid auto language detection; runs automatically when a video/audio file is added. Replaces Whisper. Phone test pending.
