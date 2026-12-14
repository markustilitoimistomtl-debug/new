#!/usr/bin/env python3
"""Upottaa ../beatrush.bin -ROMin sivupohjaan: python3 web/build.py"""
import base64, os
d = os.path.dirname(os.path.abspath(__file__))
rom = base64.b64encode(open(os.path.join(d, '..', 'beatrush.bin'), 'rb').read()).decode()
html = open(os.path.join(d, 'template.html'), encoding='utf-8').read().replace('__ROM__', rom)
open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(html)
print('web/index.html', len(html), 'tavua')
