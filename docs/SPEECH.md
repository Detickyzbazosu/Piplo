# Speech and recording

## Try a local preview

The app works without external keys. It uses cached neural speech when available and device speech otherwise. Files in the source archive exclude voices, model weights and generated MP3s. The optional CPU worker uses four stock styles from [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) under its [model licence](https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE). The [upstream Node helper](https://github.com/supertone-inc/supertonic/blob/1e9799e964ea4c0dad7cde993b65c3c813a7b373/nodejs/helper.js) is adapted for local inference. Its MIT notice is in speech-tools/LICENSE-SUPERTONE. No individual voices were cloned.

Review the licence, stop the local server and run these commands from the project root. The optional download requires network access and several hundred MB. The downloader validates a pinned model revision and each file hash. Keep the model licence with local files.

```sh
npm ci --prefix speech-tools --ignore-scripts
node speech-tools/download.mjs
npm run audio -- --preview
npm run audio -- --preview --words
npm start
```

The optional --words pass prioritizes words used in many lessons, rotating across languages. It reuses the existing voice, locale and text fingerprint, storage policy and cost controls. Playback checks a 48-clip memory cache, encrypted downloads and authorized recordings before trying the selected regional device voice. If the device has no suitable voice, use the transcript. A word tap never triggers paid synthesis.

Local generation defaults to 32 new clips per run. Set AUDIO_LANG to a locale such as de-DE to limit the run, or AUDIO_BATCH to set a batch size. Do not run two processes against the same embedded database. An isolated, zero-cost worker can use DATA_DIR=memory:// with DATABASE_URL and cloud configuration unset. PREVIEW_CHARACTERS applies only to this disposable CPU preview. Restart the app to index matching files in .data-voices. The development preview includes 820 of the original 2,200 planned phrase and voice combinations plus 510 additional word renders. Rendered assets stay outside Git. The initial local budget was 12,000 characters, then separate free CPU previews used limits of 22,000 and 38,000. These local runs incurred no speech service charges. Continue with a new CPU batch after verifying capacity.

Use the flag to choose German and scroll to B2. Open A striking headline and expand Study dialogue & grammar. Play both roles at normal speed or at 0.82× with pitch preservation. Expand the transcript to replay a turn or hear a word. New scenes use two roles, alternating between voice pairs across units. A preferred voice applies if available. A device may have fewer voices. Word buttons, free-form tutor replies and missing segments can use device speech. Prepared words and course lines have cached neural recordings.

The local engine accepts language codes. It does not guarantee a particular regional accent. Native reviewers still need to check cadence, pronunciation, punctuation, names, spelling exercises and speaker continuity before release. Browser recognition may send audio to the device provider. Recording for self-comparison uses MediaRecorder and a temporary local URL, stops after one minute and is released on exit. Recognition checks the transcript and highlights missed words. It cannot measure phonemes or certify an accent. Typing is always available.

## Worker and storage

[server/audio.ts](../server/audio.ts) defines the provider interface and four [Azure regional voices](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=tts) per locale. The paid adapter uses [the speech REST endpoint](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/rest-text-to-speech). The worker hashes the engine version, locale, voice and normalized phrase. Identical keys are reused across lessons. Changing the engine or encoding requires a new engine ID.

The server alone reads secrets. Production requires private object storage. AUDIO_PRIVATE_CONTAINER_SAS points to an HTTPS Azure Blob container with a short-lived scoped signature. Keep anonymous reads disabled. Grant the playback service read access only and the worker only the permissions needed for [upload](https://learn.microsoft.com/en-us/rest/api/storageservices/put-blob) and retrieval. Rotate credentials and test denied access. The API resolves up to eight fingerprints to authorized lessons and returns MP3 data without disclosing a storage address or token. Offline downloads use encrypted IndexedDB records. The app must remain open until the transfer finishes. A failed transfer can be restarted from Settings.

No cloud account or service has been provisioned. Do not enable billable speech without explicit approval. The Azure worker requires published material, an operator-approved SPEECH_BILLING_APPROVED setting, AZURE_SPEECH_KEY, AZURE_SPEECH_REGION, private storage and a positive integer SPEECH_MICROS_PER_CHARACTER. Set estimated micro-units conservatively from the applicable contract. The admin Audio tab controls daily character and estimated cost limits. One million micro-units represent one billing currency unit. The default spending limit is zero. Only after approval, use the audio script with the --azure flag for a small pilot. Preview mode disallows that adapter.

Budget reservations use a database lock. Failed or interrupted paid jobs retain their reservations to avoid a silent duplicate charge. Inspect voice_assets and reconcile with the provider before retrying. Estimates count text length and may differ from invoices. Test cloud playback, lifecycle rules, backup and restoration, subscription expiry, native microphone permissions and offline behaviour on actual devices before launch.
