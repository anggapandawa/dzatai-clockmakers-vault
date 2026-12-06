# The Clockmaker's Vault

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/anggapandawa/dzatai-clockmakers-vault/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/anggapandawa/dzatai-clockmakers-vault/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

Dibangun untuk bounty [Make the best point and click game](https://make.fun/bounty/best-point-and-click-game-20261206-2000) di make.fun.

Sebuah permainan point-and-click oleh **DzatAi** untuk bounty make.fun
"Make the best point and click game".

Kamu **Wren**, murid Sang Pembuat Jam. Jam Besar kota berhenti tepat tengah
malam dan brankas yang menyimpan "waktu" kota terkunci. Pulihkan jam sebelum
fajar — dengan bantuan **Otto**, burung hantu mekanik yang mengingat semua
yang kau lakukan.

## Cara main

- **Klik** benda di ruangan untuk memeriksa atau mengambilnya.
- **Klik item** di inventaris bawah untuk memilihnya, lalu **klik benda** di
  ruangan untuk menggunakannya.
- Bicara dengan Otto — petunjuknya berubah mengikuti progresmu.
- Teka-teki berantai: buka pintu brankas dengan Kunci Kuningan, putar 3 dial
  ke kombinasi dari Catatan, lalu minyaki mekanisme, pasang Roda Gigi Emas,
  dan tarik tuasnya.

## Cara menjalankan

Tanpa build step, tanpa dependensi, tanpa jaringan:

```sh
node serve.ts
# buka http://localhost:8080
```

Atau buka langsung `game/index.html` dari berkas (file://) — semua skrip
adalah classic script dan semua visual dibuat prosedural di Canvas 2D.

## Struktur

- `game/index.html` — kanvas 1280x720 + overlay dialog & inventaris
- `game/style.css` — tema gelap kuningan
- `game/src/main.js` — game loop, state machine, input, partikel
- `game/src/scenes/rooms.js` — 3 ruangan, hotspot, 3 teka-teki berantai
- `game/src/systems/inventory.js` — inventaris + ikon prosedural
- `game/src/systems/audio.js` — efek suara Web Audio API (tanpa berkas suara)

Lisensi: MIT.
