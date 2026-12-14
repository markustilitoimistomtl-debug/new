# BEAT RUSH – 90-luvun tanssipeli 4 kilotavussa

Atari 2600 -peli, joka tuo 1990–2000-lukujen suurimman pelimuodin, **rytmi- ja
tanssipelit** (Dance Dance Revolution 1998, Beatmania 1997, PaRappa the Rapper 1996),
vuoden 1977 laitteelle. Koko peli on yksi **4096 tavun** ROM-moduuli ilman
lisäpiirejä, ja se käyttää vain konsolin omat **128 tavua RAM-muistia**.

| Demo / otsikko | Peli | Tulos (epäonnistui) |
|---|---|---|
| ![otsikko](screenshots/title.png) | ![peli](screenshots/play.png) | ![tulos](screenshots/res.png) |

## Pelin idea

Nuolia putoaa neljällä kaistalla (◄ ▼ ▲ ►) kohti ruudun alareunan
vastaanottimia. Kun nuoli osuu vastaanottimeen, pelaaja kääntää ohjainsauvaa
samaan suuntaan musiikin tahdissa.

* **Hypyt:** vinot suunnat painavat kahta nuolta kerralla (esim. ◄+► tai ▼+▲),
  kuten DDR:n "jump"-askeleet.
* **Arviot:** PERFECT (5 p), GREAT (3 p), GOOD (1 p), MISS. Kun osut, kaistan
  vastaanotin syttyy täytenä arvion värillä: PERFECT valkoinen, GREAT
  keltainen, GOOD vihreä. Ohilyönnissä vastaanotin palaa punaisena ja kenttä
  välähtää punaisena.
* **Combo-laskuri** oikeassa yläkulmassa, nollautuu ohilyönnistä.
* **Elinvoimapalkki** (DDR:n "dance gauge"): osumat täyttävät, ohilyönnit
  vievät 3 pykälää. Tyhjä palkki = FAILED. Vähissä palkki vilkkuu punaisena.
* **Nuottien värit kertovat rytmin** kuten DDR:ssä: punainen = neljäsosa,
  sininen = kahdeksasosa, keltainen = 16-osa.
* **Vastaanottimet sykkivät** neljäsosien tahdissa ja täyttyvät painettaessa.
* **Attract mode:** otsikkoruudulla automaattipelaaja pelaa kappaletta ja logo
  vaihtaa sateenkaarivärejä – 90-luvun pelihallien tapaan.
* **Tulosruutu:** pisteet, suurin combo ja arvosana: **AA** (pelkkiä
  PERFECTejä), **A** (ei ohilyöntejä), **B** (alle 5), **C** (alle 11),
  **D**, **F** (palkki loppui).

### Musiikki

Eurodance-kappale (90 BPM, 32 tahtia, noin puolitoista minuuttia):

* **Kanava 0:** oktaaveissa hyppivä basso, sointukulku Am – F – C – G
* **Kanava 1:** rummut (potku, virveli, hi-hat) neljällä tyylillä: intro,
  täysi biitti, breakdown ja tahdin lopun fillit

Nuottikartta on käsin tehty niin, että vaikeus kasvaa: neljäsosista
kahdeksasosiin, hyppyihin, synkooppeihin ja lopuksi 16-osaketjuihin.

## Ohjelmointikieli: 6502-assembly

Valinta on **MOS 6502 -assembly** (DASM-syntaksi), ja se on käytännössä ainoa
järkevä vaihtoehto tähän peliin:

1. **Kuva piirretään ohjelmallisesti juova kerrallaan.** 2600:ssa ei ole
   näyttömuistia: prosessorin on kirjoitettava grafiikkarekisterit jokaisella
   192 juovalla tarkalleen oikeaan aikaan (76 kellojaksoa / juova).
   Pisterivin oikean puolen grafiikka kirjoitetaan kesken juovan jaksolla 44 ja
   57, ja tällainen ajoitus onnistuu vain, kun jokaisen käskyn kesto on tiedossa.
2. **128 tavua RAMia.** Pelin muuttujat, 19 rivin nuottipuskuri, tekstirivit ja
   pino vievät 101 + pino tavua. C-kääntäjän (cc65) pinokehykset ja ajonaikainen
   kirjasto eivät mahtuisi.
3. **4 kt ROMia.** Assembly antaa tavun tarkan hallinnan. Nyt peli vie
   **2226 tavua**, ja **1870 tavua on vapaana** lisäkappaleille.

Vaihtoehdot ja miksi ne hylättiin:

| Kieli | Arvio |
|---|---|
| **batari Basic** | Helppo, mutta valmis ydin rajoittaa: neljää itsenäistä kaistaa, keskijuovan tekstiä ja hienovieritystä ei saa tehtyä ilman omaa assembly-ydintä |
| **C (cc65)** | Liian hidas ja muistisyöppö näyttöytimeen. Pelilogiikkaan se kelpaisi, mutta 128 tavua RAMia loppuisi |
| **6502-assembly** ✔ | Juovatarkka ajoitus, täysi muistinhallinta, alustan oma kieli |

## Tekniikka lyhyesti

**Ruutu (NTSC, 262 juovaa, 60 Hz)**

```
3   VSYNC
37  VBLANK  – pelilogiikka (ohjain, ajoitus, arviointi)
192 näkyvä:
     5  yläreuna
    10  pisteet | combo / arvosana   (PF1+PF2 vasen, PF1+PF2 oikea kesken juovan)
     8  elinvoimapalkki (peilattu pelikenttä)
   160  nuottikenttä: 19 riviä × 8 juovaa + hienovieritys 0–7 juovaa
     9  vastaanottimet
30  overscan – musiikki, tekstien rakentaminen
```

**Neljä kaistaa neljällä objektilla.** TIA:ssa on kaksi pelaajasprittiä ja
kaksi ohjusta, ja kukin kaista saa yhden: ◄ = ohjus M0, ▼ = pelaaja P0,
▲ = pelaaja P1, ► = ohjus M1. Objektit sijoitetaan vaakasuunnassa kerran
käynnistyksessä. Sen jälkeen ydin vain kytkee niitä päälle ja pois
rivikohtaisten maskien perusteella. Ohjuksilla ei voi piirtää muotoja, joten
sivukaistojen nuotit ovat nuolten sijaan neliöitä (Beatmanian koskettimien
tapaan).

**Nuottien vieritys.** Jokainen askel kestää 10 ruutua. Taulukko `FineTab`
muuttaa askeleen sisäisen ruudun 0–7 juovan siirtymäksi, joten nuotit liukuvat
pehmeästi. Askelen vaihtuessa 19-tavuinen puskuri siirtyy, ja ylimmälle
riville luetaan uusi askel nuottikartasta.

**Ajoitusikkunat.** Osuma hyväksytään ±4 ruudun (±67 ms) ikkunassa:
0–1 ruutua = PERFECT, 2 = GREAT, 3 = GOOD. Myöhäinen ikkuna tarkistaa juuri
ohittaneen askeleen (`tgt`), aikainen ikkuna saapuvan askeleen (`buf+0`).

**Datan pakkaus.**

| Data | Koko |
|---|---|
| Nuottikuvio (16 askelta × 4 bittiä) | 8 tavua |
| Kappale (32 tahtia: kuvio + rumputyyli + basso-bitti) | 32 tavua |
| Fontti (21 glyfiä 3×5, normaali + peilattu PF2:lle) | 210 tavua |
| Basso lasketaan sointutaulukosta (8 tavua) | – |

## Tiedostot

| Tiedosto | Sisältö |
|---|---|
| `beatrush.asm` | Pelin lähdekoodi (6502-assembly, DASM-yhteensopiva) |
| `data.inc` | Generoitu data: fontti, nuottikuviot, kappale, rummut |
| `beatrush.bin` | Valmis 4 kt ROM-kuva |
| `tools/gen_data.py` | Nuottikarttojen, kappaleen ja fontin generaattori |
| `tools/asm6502.py` | Pieni Python-assembler (DASM-syntaksin osajoukko) |

## Selainversio

`web/template.html` sisältää pelille kirjoitetun Atari 2600 -emulaattorin
(6502-suoritin, TIA:n kuva ja ääni, RIOT-ajastin ja ohjaimet: näppäimistö ja
kosketusnapit). `python3 web/build.py` upottaa `beatrush.bin`-ROMin sivulle
`web/index.html`.

## Kääntäminen ja pelaaminen

```bash
python3 tools/gen_data.py > data.inc
```

```bash
python3 tools/asm6502.py beatrush.asm beatrush.bin
```

Tai DASM:lla:

```bash
dasm beatrush.asm -f3 -obeatrush.bin
```

Pelaa emulaattorissa [Stella](https://stella-emu.github.io/):

```bash
stella beatrush.bin
```

Stellan näppäimet: nuolinäppäimet = ohjainsauva, välilyönti = tulinappi
(aloittaa pelin), F2 = RESET.

**Omat kappaleet:** muokkaa `PATTERNS`- ja `SONG`-listoja tiedostossa
`tools/gen_data.py`, generoi `data.inc` uudelleen ja käännä.

## Testaus

Testattu Stella-emulaattorissa:

* Ruutu pysyy vakaana: 262 juovaa, 60 Hz, NTSC.
* Otsikkoruudun automaattipelaaja osuu kaikkiin nuotteihin.
* Kun ohjainta ei kosketa, peli päättyy noin viidessä sekunnissa F-arvosanaan.
* Testiversio, joka painaa kaksi ruutua etuajassa, saa GREAT-arviot:
  31 osumaa = 93 pistettä ja combo 31.

Oikealla laitteella peliä ei ole kokeiltu.
