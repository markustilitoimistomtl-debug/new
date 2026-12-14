#!/usr/bin/env python3
"""Pieni 6502-assembler, joka ymmärtää DASM-syntaksin osajoukon.

Tukee: processor, seg / seg.u, org, align, ds, .byte, .word, include,
NIMI = lauseke / NIMI equ lauseke, kaikki viralliset 6502-käskyt.
Lausekkeet: $hex, %bin, desimaali, nimet, + - * / & | ^ << >> ( ),
unaariset < (alatavu), > (ylätavu) ja -.

Käyttö: python3 asm6502.py lähde.asm tulos.bin [koko]
Tulos täytetään $FF:llä annettuun kokoon (oletus 4096) ja kirjoitetaan
ROM-alueelta $F000-$FFFF.
"""
import os
import re
import sys

OPS = {
    'adc': {'imm': 0x69, 'zp': 0x65, 'zpx': 0x75, 'abs': 0x6D, 'absx': 0x7D, 'absy': 0x79, 'indx': 0x61, 'indy': 0x71},
    'and': {'imm': 0x29, 'zp': 0x25, 'zpx': 0x35, 'abs': 0x2D, 'absx': 0x3D, 'absy': 0x39, 'indx': 0x21, 'indy': 0x31},
    'asl': {'acc': 0x0A, 'zp': 0x06, 'zpx': 0x16, 'abs': 0x0E, 'absx': 0x1E},
    'bcc': {'rel': 0x90}, 'bcs': {'rel': 0xB0}, 'beq': {'rel': 0xF0}, 'bmi': {'rel': 0x30},
    'bne': {'rel': 0xD0}, 'bpl': {'rel': 0x10}, 'bvc': {'rel': 0x50}, 'bvs': {'rel': 0x70},
    'bit': {'zp': 0x24, 'abs': 0x2C},
    'brk': {'imp': 0x00}, 'clc': {'imp': 0x18}, 'cld': {'imp': 0xD8}, 'cli': {'imp': 0x58}, 'clv': {'imp': 0xB8},
    'cmp': {'imm': 0xC9, 'zp': 0xC5, 'zpx': 0xD5, 'abs': 0xCD, 'absx': 0xDD, 'absy': 0xD9, 'indx': 0xC1, 'indy': 0xD1},
    'cpx': {'imm': 0xE0, 'zp': 0xE4, 'abs': 0xEC},
    'cpy': {'imm': 0xC0, 'zp': 0xC4, 'abs': 0xCC},
    'dec': {'zp': 0xC6, 'zpx': 0xD6, 'abs': 0xCE, 'absx': 0xDE},
    'dex': {'imp': 0xCA}, 'dey': {'imp': 0x88},
    'eor': {'imm': 0x49, 'zp': 0x45, 'zpx': 0x55, 'abs': 0x4D, 'absx': 0x5D, 'absy': 0x59, 'indx': 0x41, 'indy': 0x51},
    'inc': {'zp': 0xE6, 'zpx': 0xF6, 'abs': 0xEE, 'absx': 0xFE},
    'inx': {'imp': 0xE8}, 'iny': {'imp': 0xC8},
    'jmp': {'abs': 0x4C, 'ind': 0x6C}, 'jsr': {'abs': 0x20},
    'lda': {'imm': 0xA9, 'zp': 0xA5, 'zpx': 0xB5, 'abs': 0xAD, 'absx': 0xBD, 'absy': 0xB9, 'indx': 0xA1, 'indy': 0xB1},
    'ldx': {'imm': 0xA2, 'zp': 0xA6, 'zpy': 0xB6, 'abs': 0xAE, 'absy': 0xBE},
    'ldy': {'imm': 0xA0, 'zp': 0xA4, 'zpx': 0xB4, 'abs': 0xAC, 'absx': 0xBC},
    'lsr': {'acc': 0x4A, 'zp': 0x46, 'zpx': 0x56, 'abs': 0x4E, 'absx': 0x5E},
    'nop': {'imp': 0xEA},
    'ora': {'imm': 0x09, 'zp': 0x05, 'zpx': 0x15, 'abs': 0x0D, 'absx': 0x1D, 'absy': 0x19, 'indx': 0x01, 'indy': 0x11},
    'pha': {'imp': 0x48}, 'php': {'imp': 0x08}, 'pla': {'imp': 0x68}, 'plp': {'imp': 0x28},
    'rol': {'acc': 0x2A, 'zp': 0x26, 'zpx': 0x36, 'abs': 0x2E, 'absx': 0x3E},
    'ror': {'acc': 0x6A, 'zp': 0x66, 'zpx': 0x76, 'abs': 0x6E, 'absx': 0x7E},
    'rti': {'imp': 0x40}, 'rts': {'imp': 0x60},
    'sbc': {'imm': 0xE9, 'zp': 0xE5, 'zpx': 0xF5, 'abs': 0xED, 'absx': 0xFD, 'absy': 0xF9, 'indx': 0xE1, 'indy': 0xF1},
    'sec': {'imp': 0x38}, 'sed': {'imp': 0xF8}, 'sei': {'imp': 0x78},
    'sta': {'zp': 0x85, 'zpx': 0x95, 'abs': 0x8D, 'absx': 0x9D, 'absy': 0x99, 'indx': 0x81, 'indy': 0x91},
    'stx': {'zp': 0x86, 'zpy': 0x96, 'abs': 0x8E},
    'sty': {'zp': 0x84, 'zpx': 0x94, 'abs': 0x8C},
    'tax': {'imp': 0xAA}, 'tay': {'imp': 0xA8}, 'tsx': {'imp': 0xBA}, 'txa': {'imp': 0x8A},
    'txs': {'imp': 0x9A}, 'tya': {'imp': 0x98},
}
SIZE = {'imp': 1, 'acc': 1, 'imm': 2, 'zp': 2, 'zpx': 2, 'zpy': 2, 'rel': 2,
        'abs': 3, 'absx': 3, 'absy': 3, 'ind': 3, 'indx': 2, 'indy': 2}


class AsmError(Exception):
    pass


class Undefined(Exception):
    pass


TOKEN = re.compile(r'\s*(\$[0-9A-Fa-f]+|%[01]+|\d+|[A-Za-z_][A-Za-z0-9_.]*|<<|>>|[-+*/&|^()<>~])')


def tokenize(s):
    out, pos = [], 0
    s = s.strip()
    while pos < len(s):
        m = TOKEN.match(s, pos)
        if not m:
            raise AsmError('outo lauseke: %r' % s)
        out.append(m.group(1))
        pos = m.end()
        while pos < len(s) and s[pos].isspace():
            pos += 1
    return out


class Expr:
    def __init__(self, toks, syms):
        self.t, self.i, self.syms = toks, 0, syms

    def peek(self):
        return self.t[self.i] if self.i < len(self.t) else None

    def take(self):
        tok = self.peek()
        self.i += 1
        return tok

    def parse(self):
        v = self.binop(0)
        if self.peek() is not None:
            raise AsmError('ylimääräistä lausekkeessa: %s' % ' '.join(self.t))
        return v

    LEVELS = [['|'], ['^'], ['&'], ['<<', '>>'], ['+', '-'], ['*', '/']]

    def binop(self, lvl):
        if lvl == len(self.LEVELS):
            return self.unary()
        v = self.binop(lvl + 1)
        while self.peek() in self.LEVELS[lvl]:
            op = self.take()
            r = self.binop(lvl + 1)
            v = {'|': v | r, '^': v ^ r, '&': v & r, '<<': v << r, '>>': v >> r,
                 '+': v + r, '-': v - r, '*': v * r, '/': v // r if r else 0}[op]
        return v

    def unary(self):
        tok = self.take()
        if tok is None:
            raise AsmError('lauseke loppui kesken')
        if tok == '<':
            return self.unary() & 0xFF
        if tok == '>':
            return (self.unary() >> 8) & 0xFF
        if tok == '-':
            return -self.unary()
        if tok == '~':
            return ~self.unary()
        if tok == '(':
            v = self.binop(0)
            if self.take() != ')':
                raise AsmError('puuttuva )')
            return v
        if tok[0] == '$':
            return int(tok[1:], 16)
        if tok[0] == '%':
            return int(tok[1:], 2)
        if tok[0].isdigit():
            return int(tok)
        if tok in self.syms:
            return self.syms[tok]
        raise Undefined(tok)


def read_lines(path, seen=None):
    out = []
    base = os.path.dirname(path)
    for n, raw in enumerate(open(path, encoding='utf-8'), 1):
        line = raw.split(';', 1)[0].rstrip()
        m = re.match(r'\s+include\s+"([^"]+)"', line, re.I)
        if m:
            out.extend(read_lines(os.path.join(base, m.group(1))))
            continue
        out.append((path, n, line))
    return out


def assemble(path, size=4096):
    lines = read_lines(path)
    syms, prev = {}, None
    for pas in range(12):
        final = pas > 0 and syms == prev
        prev = dict(syms)
        rom = {}
        pc, uninit = 0, False
        newsyms = dict(syms)

        def ev(text, need=True):
            try:
                return Expr(tokenize(text), newsyms).parse()
            except Undefined as u:
                if final or need:
                    if final:
                        raise AsmError('määrittelemätön nimi: %s' % u)
                return None

        for (fn, n, line) in lines:
            if not line.strip():
                continue
            try:
                label = None
                if not line[0].isspace():
                    parts = line.split(None, 1)
                    label = parts[0].rstrip(':')
                    rest = parts[1] if len(parts) > 1 else ''
                else:
                    rest = line.strip()
                m = re.match(r'(=|equ\b)\s*(.*)', rest, re.I)
                if label and m:
                    v = ev(m.group(2))
                    if v is not None:
                        newsyms[label] = v
                    continue
                if label:
                    newsyms[label] = pc
                if not rest:
                    continue
                mn, _, arg = rest.partition(' ')
                mnl = mn.lower()
                arg = arg.strip()
                if mnl == 'processor':
                    continue
                if mnl in ('seg', 'seg.u'):
                    uninit = mnl == 'seg.u'
                    continue
                if mnl == 'org':
                    pc = ev(arg)
                    continue
                if mnl == 'align':
                    a = ev(arg)
                    pc = (pc + a - 1) // a * a
                    continue
                if mnl == 'ds':
                    pc += ev(arg)
                    continue
                if mnl in ('.byte', 'byte', 'dc.b', '.word', 'word', 'dc.w'):
                    w = 2 if 'w' in mnl else 1
                    for item in arg.split(','):
                        v = ev(item, need=False)
                        v = 0 if v is None else v
                        if w == 1:
                            if final and not -128 <= v <= 255:
                                raise AsmError('tavu yli rajan: %d' % v)
                            rom[pc] = v & 0xFF
                        else:
                            rom[pc] = v & 0xFF
                            rom[pc + 1] = (v >> 8) & 0xFF
                        pc += w
                    continue
                if mnl not in OPS:
                    raise AsmError('tuntematon käsky: %s' % mn)
                modes = OPS[mnl]
                a = arg.replace(' ', '')
                al = a.lower()
                val = None
                if 'rel' in modes:
                    mode = 'rel'
                    val = ev(a, need=False)
                elif not a or al == 'a':
                    mode = 'acc' if 'acc' in modes else 'imp'
                elif a.startswith('#'):
                    mode = 'imm'
                    val = ev(a[1:], need=False)
                elif a.startswith('(') and al.endswith('),y'):
                    mode = 'indy'
                    val = ev(a[1:-3], need=False)
                elif a.startswith('(') and al.endswith(',x)'):
                    mode = 'indx'
                    val = ev(a[1:-3], need=False)
                elif a.startswith('(') and a.endswith(')') and 'ind' in modes:
                    mode = 'ind'
                    val = ev(a[1:-1], need=False)
                else:
                    idx = ''
                    if al.endswith(',x') or al.endswith(',y'):
                        idx = al[-1]
                        a = a[:-2]
                    val = ev(a, need=False)
                    zp = val is not None and 0 <= val < 256
                    if zp and ('zp' + idx) in modes:
                        mode = 'zp' + idx
                    else:
                        mode = 'abs' + idx
                if mode not in modes:
                    raise AsmError('osoitusmuoto %s ei käy käskylle %s' % (mode, mn))
                op = modes[mode]
                sz = SIZE[mode]
                v = 0 if val is None else val
                if mode == 'rel':
                    off = v - (pc + 2)
                    if final and not -128 <= off <= 127:
                        raise AsmError('haara liian kaukana (%d)' % off)
                    bts = [op, off & 0xFF]
                elif sz == 2:
                    if final and mode != 'imm' and not 0 <= v < 256:
                        raise AsmError('arvo ei mahdu tavuun')
                    if final and mode == 'imm' and not -128 <= v <= 255:
                        raise AsmError('välitön arvo ei mahdu tavuun: %d' % v)
                    bts = [op, v & 0xFF]
                else:
                    bts = [op, v & 0xFF, (v >> 8) & 0xFF]
                if uninit:
                    raise AsmError('koodia seg.u-osiossa')
                for i, b in enumerate(bts):
                    rom[pc + i] = b
                pc += sz
            except AsmError as e:
                raise AsmError('%s:%d: %s\n    %s' % (fn, n, e, line))
        syms = newsyms
        if final:
            base = 0x10000 - size
            img = bytearray([0xFF] * size)
            used = 0
            for addr, b in rom.items():
                if not base <= addr < 0x10000:
                    raise AsmError('osoite $%04X ROMin ulkopuolella' % addr)
                img[addr - base] = b
                used += 1
            return bytes(img), syms, used
    raise AsmError('nimet eivät vakiintuneet')


if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    args = [a for a in sys.argv[3:] if not a.startswith('-')]
    size = int(args[0]) if args else 4096
    try:
        img, syms, used = assemble(src, size)
    except AsmError as e:
        sys.exit('VIRHE: %s' % e)
    open(out, 'wb').write(img)
    print('%s: %d tavua ROMia, käytössä %d (vapaana %d)' % (out, size, used, size - used))
    if '-sym' in sys.argv:
        for k in sorted(syms, key=lambda k: syms[k]):
            print('%-14s $%04X' % (k, syms[k]))
