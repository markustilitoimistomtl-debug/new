; =====================================================================
;  BEAT RUSH - 90-luvun tanssipelityylinen rytmipeli Atari 2600:lle
;  4 kt ROM, 128 tavua RAMia, ei lisäpiirejä.
;
;  Kääntäminen:  dasm beatrush.asm -f3 -obeatrush.bin
;           tai: python3 tools/asm6502.py beatrush.asm beatrush.bin
;
;  Ohjaus: ohjainsauva vasen/alas/ylös/oikea = neljä kaistaa,
;          vinot suunnat = "hyppy" (kaksi nuolta yhtä aikaa),
;          tulinappi tai RESET = aloita.
; =====================================================================
	processor 6502

; ---- TIA (kirjoitus) ----
VSYNC	= $00
VBLANK	= $01
WSYNC	= $02
NUSIZ0	= $04
NUSIZ1	= $05
COLUP0	= $06
COLUP1	= $07
COLUPF	= $08
COLUBK	= $09
CTRLPF	= $0A
PF0	= $0D
PF1	= $0E
PF2	= $0F
RESP0	= $10
AUDC0	= $15
AUDC1	= $16
AUDF0	= $17
AUDF1	= $18
AUDV0	= $19
AUDV1	= $1A
GRP0	= $1B
GRP1	= $1C
ENAM0	= $1D
ENAM1	= $1E
HMP0	= $20
HMOVE	= $2A
HMCLR	= $2B
; ---- TIA (luku) ----
INPT4	= $0C
; ---- RIOT ----
SWCHA	= $0280
SWCHB	= $0282
INTIM	= $0284
TIM64T	= $0296

; ---- Vakiot ----
ROWS	= 19		; näkyvät nuottirivit
STEPLEN	= 10		; ruutua / 16-osa  (90 BPM)
WIN	= 4		; osumaikkuna ±4 ruutua
MODE_DEMO = 0
MODE_PLAY = 1
MODE_RES  = 2
COL_MISS = $42

; =====================================================================
;  RAM ($80-$FF)
; =====================================================================
	seg.u vars
	org $80
frame	ds 1
mode	ds 1
pos	ds 1		; "nyt"-askel tahdissa 0-15
bar	ds 1		; "nyt"-tahti
sub	ds 1		; ruutu askeleen sisällä 0..STEPLEN-1
fine	ds 1		; hienovieritys 0-7
phase	ds 1		; nuottien värivaihe
rbar	ds 1		; nuottikartan lukija (19 askelta edellä)
rpos	ds 1
tgt	ds 1		; juuri vastaanottimen ohittanut askel (myöhäinen ikkuna)
buf	ds ROWS		; buf+0 = seuraava saapuva askel, buf+18 = ylin rivi
life	ds 1		; 0-16
scoreHi	ds 1		; BCD
scoreLo	ds 1
combo	ds 1		; BCD
maxCombo ds 1
misses	ds 1
nonPerf	ds 1
held	ds 1
newp	ds 1
prevJoy	ds 1
prevFire ds 1
fireEdge ds 1
demoLit	ds 1
dispPress ds 1
m0	ds 1
m1	ds 1
m2	ds 1
m3	ds 1
rp0	ds 2
rp1	ds 2
rp2	ds 2
rp3	ds 2
L1	ds 5
L2	ds 5
R1	ds 5
R2	ds 5
g0	ds 8
tmp	ds 1
tmp2	ds 1
bgCol	ds 1
flashCol ds 1
flashT	ds 1
gaugeCol ds 1
recCol	ds 1
recCol1	ds 1
hitMask	ds 1
hitT	ds 1
hitCol	ds 1
txtCol0	ds 1
txtCol1	ds 1
bassVol	ds 1
drumType ds 1
drumT	ds 1
grade1	ds 1
grade2	ds 1
RAMEND	ds 1

; =====================================================================
;  Koodi
; =====================================================================
	seg code
	org $F000

Reset
	sei
	cld
	ldx #0
	txa
ClrLp	dex
	txs
	pha
	bne ClrLp		; nollaa RAM ja TIA, pino = $FF

	lda #$30		; ohjukset 8 pikseliä leveiksi
	sta NUSIZ0
	sta NUSIZ1
	ldx #0
	lda #68			; P0 = alas-kaista
	jsr PosObject
	ldx #1
	lda #84			; P1 = ylös-kaista
	jsr PosObject
	ldx #2
	lda #52			; M0 = vasen kaista
	jsr PosObject
	ldx #3
	lda #100		; M1 = oikea kaista
	jsr PosObject
	sta WSYNC
	sta HMOVE
	lda #>Shapes
	sta rp0+1
	sta rp1+1
	sta rp2+1
	sta rp3+1
	jsr InitSong

; ---------------------------------------------------------------------
MainLoop
	lda #2
	sta WSYNC
	sta VBLANK
	sta VSYNC
	sta WSYNC
	sta WSYNC
	sta WSYNC
	lda #0
	sta VSYNC
	lda #44
	sta TIM64T
	jsr Logic
WaitVB	lda INTIM
	bne WaitVB
	sta WSYNC
	sta VBLANK		; A = 0 -> kuva päälle

; ---------------------- Näyttöydin: 192 riviä ------------------------
	ldx #5
TopGap	sta WSYNC
	dex
	bne TopGap
	lda #2			; SCORE-tila: vasen puoli P0-värillä, oikea P1
	sta CTRLPF
	lda txtCol0
	sta COLUP0
	lda txtCol1
	sta COLUP1

	ldx #4			; 5 fonttiriviä x 2 juovaa
DigRow	ldy #2
DigLine	sta WSYNC		; 0
	lda L1,x		; 4
	sta PF1			; 7
	lda L2,x		; 11
	sta PF2			; 14
	lda R1,x		; 18
	nop
	nop
	nop
	nop
	nop
	nop
	nop
	nop
	nop
	nop			; 38
	bit $80			; 41
	sta PF1			; 44  oikean puolen PF1
	lda R2,x		; 48
	nop
	nop
	nop			; 54
	sta PF2			; 57  oikean puolen PF2
	dey
	bne DigLine
	dex
	bpl DigRow

	sta WSYNC		; väli 1
	lda #0
	sta PF1
	sta PF2
	lda #1			; peilattu pelikenttä elinvoimapalkille
	sta CTRLPF
	lda gaugeCol
	sta COLUPF
	ldy life
	lda GaugeA,y
	sta tmp
	lda GaugeB,y
	sta tmp2
	sta WSYNC		; väli 2
	sta WSYNC		; palkki 1
	lda tmp
	sta PF1
	lda tmp2
	sta PF2
	sta WSYNC		; palkki 2
	sta WSYNC		; palkki 3
	sta WSYNC		; palkki 4
	sta WSYNC		; väli 3
	lda #0
	sta PF1
	sta PF2
	sta CTRLPF
	lda bgCol
	sta COLUBK
	sta WSYNC		; väli 4

	; --- nuottikenttä: fine + 19*8 + (8-fine) = 160 riviä ---
	ldy fine
	beq NoFine
FineLp	sta WSYNC
	dey
	bne FineLp
NoFine	ldx #ROWS-1
RowLp	sta WSYNC		; rivin valmistelujuova (tyhjä)
	lda #0
	sta GRP0
	sta GRP1
	sta ENAM0
	sta ENAM1
	ldy buf,x
	lda Lane0T,y
	sta m0
	lda Lane1T,y
	sta m1
	lda Lane2T,y
	sta m2
	lda Lane3T,y
	sta m3
	txa
	clc
	adc phase
	tay
	lda NoteCol,y		; DDR-tyyli: väri kertoo tahdin osan
	sta COLUP0
	sta COLUP1
	ldy #7
LineLp	sta WSYNC
	lda MisShape,y
	and m0
	sta ENAM0
	lda DownShape,y
	and m1
	sta GRP0
	lda UpShape,y
	and m2
	sta GRP1
	lda MisShape,y
	and m3
	sta ENAM1
	dey
	bne LineLp
	dex
	bpl RowLp
	lda #8
	sec
	sbc fine
	tay
	sta WSYNC		; 1. alareunan juova: sammuta objektit
	lda #0
	sta GRP0
	sta GRP1
	sta ENAM0
	sta ENAM1
	dey
	beq BotDone
BotLp	sta WSYNC
	dey
	bne BotLp
BotDone

	; --- vastaanottimet (9 riviä) ---
	sta WSYNC
	lda #0
	sta COLUBK
	lda recCol
	sta COLUP0
	lda recCol1
	sta COLUP1
	ldy #7
RecLp	sta WSYNC
	lda (rp0),y
	sta ENAM0
	lda (rp1),y
	sta GRP0
	lda (rp2),y
	sta GRP1
	lda (rp3),y
	sta ENAM1
	dey
	bne RecLp
	sta WSYNC
	lda #0
	sta GRP0
	sta GRP1
	sta ENAM0
	sta ENAM1

; ---------------------------- Overscan -------------------------------
	lda #2
	sta VBLANK
	lda #35
	sta TIM64T
	jsr Sound
	jsr Text
WaitOS	lda INTIM
	bne WaitOS
	jmp MainLoop

; =====================================================================
;  PosObject: A = x-koordinaatti, X = objekti (0=P0 1=P1 2=M0 3=M1)
; =====================================================================
PosObject
	sta WSYNC
	sec
PosDiv	sbc #15
	bcs PosDiv
	eor #7
	asl
	asl
	asl
	asl
	sta HMP0,x
	sta RESP0,x
	rts

; =====================================================================
;  InitSong: kappale alkuun, pisteet nollaan
; =====================================================================
InitSong
	lda #15
	sta pos
	lda #$FF
	sta bar
	ldx #0
	stx sub
	stx rbar
	stx rpos
	stx tgt
	stx scoreHi
	stx scoreLo
	stx combo
	stx maxCombo
	stx misses
	stx nonPerf
	stx flashT
	stx drumType
	stx bassVol
	lda #10
	sta life
IsFill	jsr ReadChart
	sta buf,x
	inx
	cpx #ROWS
	bne IsFill
	rts

; =====================================================================
;  ReadChart: palauttaa A = seuraavan askeleen kaistabitit, siirtää lukijaa
; =====================================================================
ReadChart
	lda rbar
	cmp #SONGLEN
	bcs RcZero
	tay
	lda Song,y
	and #$1F
	asl
	asl
	asl
	sta tmp
	lda rpos
	lsr			; C = pariton askel
	ora tmp
	tay
	lda Patterns,y
	bcs RcOdd
	lsr
	lsr
	lsr
	lsr
RcOdd	and #$0F
	pha
	inc rpos
	lda rpos
	cmp #16
	bne RcNB
	lda #0
	sta rpos
	inc rbar
RcNB	pla
	rts
RcZero	lda #0
	rts

; =====================================================================
;  Advance: siirrä nuotteja yksi askel, soita musiikin askel
; =====================================================================
Advance
	lda buf
	sta tgt
	ldx #0
AdvSh	lda buf+1,x
	sta buf,x
	inx
	cpx #ROWS-1
	bne AdvSh
	jsr ReadChart
	sta buf+ROWS-1
	inc pos
	lda pos
	cmp #16
	bne PlayStep
	lda #0
	sta pos
	inc bar
	; jatkuu PlayStepiin

; ---- PlayStep: rummut ja basso askeleelle (bar,pos) ----
PlayStep
	ldy bar
	cpy #SONGLEN
	bcs PsEnd
	lda Song,y
	sta tmp
	and #$60		; tyyli*32 -> tyyli*16
	lsr
	ora pos
	tay
	lda DrumPat,y
	beq PsBass
	sta drumType
	lda #0
	sta drumT
PsBass	lda tmp
	bpl PsEnd		; ei bassoa tässä tahdissa
	lda pos
	lsr
	bcs PsEnd		; vain parilliset 16-osat
	and #1			; joka toinen kahdeksasosa oktaavia ylempää
	sta tmp2
	lda bar
	and #3			; sointukulku Am - F - C - G
	asl
	ora tmp2
	tay
	lda BassF,y
	sta AUDF0
	lda #12
	sta AUDC0
	lda #10
	sta bassVol
PsEnd	rts

; =====================================================================
;  Logic: pelilogiikka (VBLANK-aikana)
; =====================================================================
Logic
	inc frame
	; --- ohjain ---
	lda SWCHA
	eor #$FF
	lsr
	lsr
	lsr
	lsr
	tay
	lda JoyMap,y
	sta held
	lda prevJoy
	eor #$FF
	and held
	sta newp
	lda held
	sta prevJoy
	; --- tulinappi tai RESET ---
	lda INPT4
	eor #$FF
	and #$80
	sta tmp
	lda SWCHB
	lsr
	bcs NoRst
	lda #$80
	sta tmp
NoRst	lda prevFire
	eor #$FF
	and tmp
	sta fireEdge
	lda tmp
	sta prevFire

	lda mode
	cmp #MODE_RES
	bne LgPlay
	lda #0
	sta dispPress
	lda fireEdge
	bne ResGo
	jmp LgVis
ResGo	lda #MODE_DEMO
	sta mode
	jsr InitSong
	jmp LgVis

LgPlay	lda fireEdge
	beq LgNoSt
	lda mode
	bne LgNoSt
	jsr InitSong		; demo -> peli
	lda #MODE_PLAY
	sta mode
LgNoSt
	; --- ajoitus ---
	inc sub
	lda sub
	cmp #STEPLEN
	bne LgNoAdv
	lda #0
	sta sub
	jsr Advance
LgNoAdv	ldy sub
	lda FineTab,y
	sta fine

	lda held
	sta dispPress
	lda mode
	bne LgJudge
	; demo: automaattipelaaja osuu kaikkiin täydellisesti
	lda #0
	sta newp
	lda sub
	bne DmNo
	lda tgt
	sta newp
	sta demoLit
DmNo	lda #0
	ldx sub
	cpx #3
	bcs DmNoLit
	lda demoLit
DmNoLit	sta dispPress

LgJudge	; myöhäinen ikkuna: sub 0..WIN-1, kohde tgt
	lda sub
	cmp #WIN
	bcs NotLate
	lda newp
	and tgt
	beq NotLate
	sta hitMask
	eor tgt
	sta tgt
	ldy sub
	lda RateTab,y
	jsr Judge
NotLate	; aikainen ikkuna: viimeiset WIN ruutua, kohde buf+0
	lda sub
	cmp #STEPLEN-WIN
	bcc NotEarly
	lda newp
	and buf
	beq NotEarly
	sta hitMask
	eor buf
	sta buf
	lda #STEPLEN-1
	sec
	sbc sub
	tay
	lda RateTab,y
	jsr Judge
NotEarly ; ohi mennyt nuotti = MISS
	lda sub
	cmp #WIN
	bne NoMiss
	lda tgt
	beq NoMiss
	sta hitMask
	lda #0
	sta tgt
	jsr Miss
NoMiss
	; --- loppu / epäonnistuminen ---
	lda mode
	beq LgDemoEnd
	lda life
	beq GoRes
	lda bar
	cmp #SONGLEN
	bne LgVis
GoRes	jsr EnterResults
	jmp LgVis
LgDemoEnd
	lda bar
	cmp #SONGLEN
	bne LgVis
	jsr InitSong

LgVis	; --- visuaalit ---
	lda #0
	ldx flashT
	beq NoFl
	dec flashT
	lda flashCol
NoFl	sta bgCol
	ldx pos
	inx
	txa
	and #3
	sta phase
	; elinvoimapalkin väri: vähissä vilkkuu punaisena
	lda #$C6
	ldx life
	cpx #5
	bcs GcOk
	lda frame
	and #8
	beq GcOk
	lda #$46
GcOk	sta gaugeCol
	; vastaanottimet sykkivät neljäsosien tahdissa
	ldx #$06
	lda sub
	cmp #2
	bcs RcDim
	lda pos
	and #3
	bne RcDim
	ldx #$0A
	lda mode
	cmp #MODE_RES
	bne RcDim
	ldx #$06
RcDim	stx recCol
	stx recCol1
	; osuma/ohilyönti: kaistan vastaanotin syttyy arvion värillä
	lda #0
	sta tmp
	lda hitT
	beq NoHit
	dec hitT
	lda hitMask
	sta tmp
	and #$03		; kaistat 0-1 jakavat värin COLUP0
	beq NoHit0
	lda hitCol
	sta recCol
NoHit0	lda hitMask
	and #$0C		; kaistat 2-3 jakavat värin COLUP1
	beq NoHit
	lda hitCol
	sta recCol1
NoHit	; vastaanottimien muodot: painettu tai osuttu = täysi, muuten ääriviiva
	lda dispPress
	ora tmp
	lsr
	ldx #<MisHollow
	bcc Rp0
	ldx #<MisShape
Rp0	stx rp0
	lsr
	ldx #<DownHollow
	bcc Rp1
	ldx #<DownShape
Rp1	stx rp1
	lsr
	ldx #<UpHollow
	bcc Rp2
	ldx #<UpShape
Rp2	stx rp2
	lsr
	ldx #<MisHollow
	bcc Rp3
	ldx #<MisShape
Rp3	stx rp3
	rts

; ---- Judge: A = arvio (0 PERFECT, 1 GREAT, 2 GOOD) ----
Judge
	tay
	lda JudgeCol,y
	sta flashCol
	lda HitColT,y
	sta hitCol
	lda #16
	sta hitT
	lda #5
	sta flashT
	sed
	clc
	lda scoreLo
	adc Points,y
	sta scoreLo
	lda scoreHi
	adc #0
	sta scoreHi
	lda combo
	cmp #$99
	beq JdCmax
	clc
	adc #1
	sta combo
JdCmax	cld
	lda combo
	cmp maxCombo
	bcc JdNoMax
	sta maxCombo
JdNoMax	lda life
	clc
	adc LifeGain,y
	cmp #17
	bcc JdLife
	lda #16
JdLife	sta life
	cpy #0
	beq JdDone
	inc nonPerf
JdDone	rts

; ---- Miss ----
Miss
	lda #0
	sta combo
	inc misses
	lda #COL_MISS
	sta flashCol
	lda #$44
	sta hitCol
	lda #16
	sta hitT
	lda #6
	sta flashT
	lda life
	sec
	sbc #3
	bcs MsOk
	lda #0
MsOk	sta life
	rts

; ---- EnterResults: tyhjennä kenttä, laske arvosana ----
EnterResults
	lda #MODE_RES
	sta mode
	lda #0
	sta tgt
	sta fine
	sta flashT
	ldx #ROWS-1
ErClr	sta buf,x
	dex
	bpl ErClr
	lda #16			; tyhjä glyfi
	sta grade2
	lda life
	bne ErAlive
	lda #$0F		; F = FAILED
	bne ErSet
ErAlive	lda misses
	bne ErB
	lda #$0A		; A
	ldx nonPerf
	bne ErSet
	sta grade2		; AA = pelkkiä PERFECTejä
	bne ErSet
ErB	ldx #$0B
	cmp #5
	bcc ErX
	inx			; C
	cmp #11
	bcc ErX
	inx			; D
ErX	txa
ErSet	sta grade1
	rts

; =====================================================================
;  Sound: basso kanavalla 0, rummut kanavalla 1 (overscan)
; =====================================================================
Sound
	lda mode
	cmp #MODE_RES
	bne SnOn
	lda #0
	sta AUDV0
	sta AUDV1
	rts
SnOn	lda bassVol
	sta AUDV0
	beq SnDrum
	lda frame
	and #1
	bne SnDrum
	dec bassVol
SnDrum	ldy drumType
	beq SnOff
	ldx drumT
	cpx #8
	bcs SnOff
	lda DrumC,y
	sta AUDC1
	tya
	asl
	asl
	asl
	ora drumT
	tay
	lda DrumF,y
	sta AUDF1
	lda DrumV,y
	sta AUDV1
	inc drumT
	rts
SnOff	lda #0
	sta AUDV1
	rts

; =====================================================================
;  Text: rakentaa ylärivin (otsikko / pisteet / tulos) PF-tavuiksi
; =====================================================================
Text
	lda mode
	bne TxScore
	ldx #7
TxTitle	lda TitleG,x
	sta g0,x
	dex
	bpl TxTitle
	lda frame		; 90-luvun sateenkaarilogo
	and #$F0
	ora #$0A
	sta txtCol0
	clc
	adc #$40
	sta txtCol1
	jmp MakeText
TxScore	lda scoreHi
	ldx #0
	jsr SplitBCD
	lda scoreLo
	jsr SplitBCD
	lda combo
	ldy mode
	cpy #MODE_RES
	bne TxCombo
	lda maxCombo
TxCombo	jsr SplitBCD
	lda #16
	sta g0+6
	sta g0+7
	lda #$0E
	sta txtCol0
	lda #$1C
	sta txtCol1
	cpy #MODE_RES
	bne MakeText
	lda grade1
	sta g0+6
	lda grade2
	sta g0+7
	lda frame
	and #$F0
	ora #$08
	sta txtCol1
	; jatkuu MakeTextiin

; ---- MakeText: g0..g7 glyfi-indeksit -> L1/L2/R1/R2 ----
MakeText
	ldx #7
MtMul	lda g0,x		; indeksi * 5
	asl
	asl
	clc
	adc g0,x
	sta g0,x
	dex
	bpl MtMul
	ldx #0
MtRow	ldy g0
	lda Font,y
	and #$F0
	sta tmp
	ldy g0+1
	lda Font,y
	and #$0F
	ora tmp
	sta L1,x
	ldy g0+2
	lda RFont,y
	and #$0F
	sta tmp
	ldy g0+3
	lda RFont,y
	and #$F0
	ora tmp
	sta L2,x
	ldy g0+4
	lda Font,y
	and #$F0
	sta tmp
	ldy g0+5
	lda Font,y
	and #$0F
	ora tmp
	sta R1,x
	ldy g0+6
	lda RFont,y
	and #$0F
	sta tmp
	ldy g0+7
	lda RFont,y
	and #$F0
	ora tmp
	sta R2,x
	ldy #7
MtInc	lda g0,y
	clc
	adc #1
	sta g0,y
	dey
	bpl MtInc
	inx
	cpx #5
	bne MtRow
	rts

; ---- SplitBCD: A -> g0[x], g0[x+1]; x += 2 ----
SplitBCD
	pha
	lsr
	lsr
	lsr
	lsr
	sta g0,x
	inx
	pla
	and #$0F
	sta g0,x
	inx
	rts

; =====================================================================
;  Taulukot
; =====================================================================
	align 256
Shapes				; kaikki muodot samalla sivulla (osoittimet)
;            index: 0   1   2   3   4   5   6   7   (7 = ylin juova)
MisShape	.byte $00,$02,$02,$02,$02,$02,$02,$02
MisHollow	.byte $00,$02,$00,$00,$00,$00,$00,$02
DownShape	.byte $00,$18,$3C,$7E,$FF,$3C,$3C,$3C
DownHollow	.byte $00,$18,$24,$42,$E7,$24,$24,$3C
UpShape		.byte $00,$3C,$3C,$3C,$FF,$7E,$3C,$18
UpHollow	.byte $00,$3C,$24,$24,$E7,$42,$24,$18

; nuottien värit: neljäsosa punainen, 8-osa sininen, 16-osa keltainen
NoteCol	.byte $46,$1C,$86,$1C,$46,$1C,$86,$1C
	.byte $46,$1C,$86,$1C,$46,$1C,$86,$1C
	.byte $46,$1C,$86,$1C,$46,$1C,$86,$1C

FineTab	.byte 0,1,2,2,3,4,5,6,6,7	; round(sub*8/10)
RateTab	.byte 0,0,1,2		; etäisyys ruutuina -> PERFECT/GREAT/GOOD
HitColT	.byte $0E,$1E,$C8	; osuman väri: valkoinen, keltainen, vihreä

JudgeCol .byte $62,$C2,$22	; PERFECT, GREAT, GOOD -välähdys
Points	.byte $05,$03,$01	; BCD
LifeGain .byte 1,1,0

; basso: AUDC=12, (perussävel, oktaavi) sointua kohti: Am F C G
BassF	.byte 47,23, 59,29, 39,19, 52,26

; rummut: 0 -, 1 potku, 2 virveli, 3 hi-hat
DrumC	.byte 0,6,8,8
DrumF	.byte 0,0,0,0,0,0,0,0
	.byte 2,4,6,8,10,12,14,16
	.byte 6,7,8,9,10,11,12,13
	.byte 0,0,0,0,0,0,0,0
DrumV	.byte 0,0,0,0,0,0,0,0
	.byte 15,13,11,9,7,4,2,0
	.byte 14,12,10,8,6,4,2,0
	.byte 6,3,1,0,0,0,0,0

	include "data.inc"

; =====================================================================
	org $FFFC
	.word Reset
	.word Reset
