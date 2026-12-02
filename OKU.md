# Sinema motoru + repo videosu hattı
- motor/: three.js sinema motoru (kapsul-render.js, sinema.html [pc sahnesi özelleştirilebilir], karakter-ref.js ...). node_modules yok: motor/ içinde `npm i playwright && npx playwright install chromium`.
- kurgu_genel.py <spec.json>: ElevenLabs kelime zamanlarından sinema.json + omer_iz.wav + robot_iz.wav (cümle sızıntısı düzeltmeli).
- ses.py: efektleri karıştırır (karisim.wav, efekt-kaydi.md).
- render.sh <klasör>: 12 sn'lik parçalarla render + ses master (yollar /home/claude/repo ve motor yolu için içeriden düzenle).
- ornek-spec.json: spec biçimi (satir O1..O7/R1..R6, sira, kin, repo, ad, kisa) + omer.txt / robot.txt.
- Ses: Ömer ZZKcS6dFJiJMnwa9H6ca, robot pDx8Z50wrzWlatwIixrm, eleven_v4, TEK take; scribe_v1 ile words.json (omer_k.json, robot_k.json); mp3: omer.mp3, robot.mp3.
- Son mix: volume=5.5dB,alimiter=limit=0.76 (hedef ~-14.5 LUFS, tepe <= -1.5 dB).
