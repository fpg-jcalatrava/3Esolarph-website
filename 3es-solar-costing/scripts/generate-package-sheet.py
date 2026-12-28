#!/usr/bin/env python3
"""Render a customer-facing package sheet from server-calculated prices."""
import json, sys
import reportlab
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor, white
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

ROOT=Path(__file__).resolve().parent.parent
GREEN=HexColor('#105039'); DARK=HexColor('#163d2c'); MUTED=HexColor('#667d6d'); PALE=HexColor('#edf5e9'); LIME=HexColor('#c9ed74'); BORDER=HexColor('#dbe8d9')
PAGE_W,PAGE_H=A4
FONT_DIR=Path(reportlab.__file__).resolve().parent/'fonts'
pdfmetrics.registerFont(TTFont('Brand',str(FONT_DIR/'Vera.ttf')))
pdfmetrics.registerFont(TTFont('Brand-Bold',str(FONT_DIR/'VeraBd.ttf')))

def text_fit(c,text,x,y,max_width,font='Brand',size=8,color=DARK):
    text=str(text); c.setFont(font,size);c.setFillColor(color)
    if stringWidth(text,font,size)>max_width:
        while text and stringWidth(text+'...',font,size)>max_width: text=text[:-1]
        text=text.rstrip()+'...'
    c.drawString(x,y,text)

def wrap(c,text,x,y,width,size=8,max_lines=2):
    words=str(text).split();lines=[];line=''
    for word in words:
        candidate=(line+' '+word).strip()
        if line and stringWidth(candidate,'Brand',size)>width: lines.append(line);line=word
        else: line=candidate
    if line: lines.append(line)
    for i,line in enumerate(lines[:max_lines]):
        if i==max_lines-1 and len(lines)>max_lines: line+='...'
        text_fit(c,line,x,y-i*(size+3),width,size=size)

def image_cover(c,image,x,y,w,h):
    source=ImageReader(str(image));iw,ih=source.getSize();scale=max(w/iw,h/ih)
    c.saveState();clip=c.beginPath();clip.rect(x,y,w,h);c.clipPath(clip,stroke=0,fill=0)
    c.drawImage(source,x+(w-iw*scale)/2,y+(h-ih*scale)/2,width=iw*scale,height=ih*scale,mask='auto');c.restoreState()

def card(c,p,x,y,w,h):
    c.setFillColor(white);c.setStrokeColor(BORDER);c.roundRect(x,y,w,h,9,fill=1,stroke=1)
    c.setFillColor(GREEN);c.roundRect(x,y+h-49,w,49,9,fill=1,stroke=0);c.rect(x,y+h-49,w,12,fill=1,stroke=0)
    title=f"{p['kw']} kW"+(' PLUS' if p['key'].endswith('plus') else '')
    text_fit(c,title,x+12,y+h-23,w-24,'Brand-Bold',15,white)
    text_fit(c,'HYBRID SOLAR PACKAGE',x+12,y+h-38,w-24,'Brand',7,HexColor('#cde7cf'))
    c.setFont('Brand-Bold',7);c.setFillColor(MUTED)
    c.drawString(x+12,y+h-67,'SOLAR PANELS')
    text_fit(c,f"{p['panels']} x 620 W  |  {p['panels']*.62:.2f} kWp",x+12,y+h-80,w-24,'Brand-Bold',9)
    c.setFont('Brand-Bold',7);c.setFillColor(MUTED);c.drawString(x+12,y+h-97,'INVERTER')
    wrap(c,p['inverter'] or 'To be confirmed',x+12,y+h-110,w-24,8,2)
    c.setFont('Brand-Bold',7);c.setFillColor(MUTED);c.drawString(x+12,y+h-128,'BATTERY')
    battery='None' if p['batteries']==0 else f"{p['batteries']} x {p['battery'] or 'To be confirmed'}"
    wrap(c,battery,x+12,y+h-140,w-24,8,1)
    if p.get('sameBrand'): text_fit(c,'MATCHED INVERTER & BATTERY BRANDS',x+12,y+h-156,w-24,'Brand-Bold',5.6,GREEN)
    c.setFillColor(LIME);c.roundRect(x+8,y+8,w-16,42,6,fill=1,stroke=0)
    text_fit(c,'ESTIMATED PACKAGE PRICE',x+15,y+35,w-30,'Brand-Bold',6.5,GREEN)
    amount=int(p['priceCentavos']);price=f"PHP {amount/100:,.0f}" if amount%100==0 else f"PHP {amount/100:,.2f}"
    text_fit(c,price,x+15,y+18,w-30,'Brand-Bold',14,DARK)

def detail_card(c,p,x,y,w,h):
    c.setFillColor(white);c.setStrokeColor(BORDER);c.roundRect(x,y,w,h,9,fill=1,stroke=1)
    title=f"{p['kw']} kW"+(' Plus' if p['key'].endswith('plus') else '')
    text_fit(c,title,x+16,y+h-27,w-32,'Brand-Bold',15,GREEN)
    amount=int(p['priceCentavos']);price=f"PHP {amount/100:,.0f}" if amount%100==0 else f"PHP {amount/100:,.2f}"
    c.setFont('Brand-Bold',12);c.setFillColor(GREEN);c.drawRightString(x+w-16,y+h-27,price)
    c.setStrokeColor(BORDER);c.line(x+16,y+h-39,x+w-16,y+h-39)
    left=x+16;right=x+w*.52
    text_fit(c,'SYSTEM AT A GLANCE',left,y+h-56,w*.45,'Brand-Bold',7,MUTED)
    text_fit(c,'CONFIGURED SCOPE',right,y+h-56,w*.43,'Brand-Bold',7,MUTED)
    text_fit(c,f"Inverter: {p['inverter']}",left,y+h-73,w*.46,size=8)
    text_fit(c,f"Solar: {p['panels']} x 620 W ({p['panels']*.62:.2f} kWp)",left,y+h-88,w*.46,size=8)
    battery='No battery' if p['batteries']==0 else f"{p['batteries']} x {p['battery'] or 'capacity to be confirmed'}"
    text_fit(c,'Battery: '+battery,left,y+h-103,w*.46,size=8)
    if p.get('sameBrand'): text_fit(c,'Matched inverter and battery brands*',left,y+h-120,w*.46,'Brand-Bold',7,GREEN)
    highlights=p.get('highlights') or []
    if highlights:
        for i,highlight in enumerate(highlights[:4]):
            c.setFillColor(HexColor('#6ea94b'));c.circle(right+3,y+h-71-i*15,2,fill=1,stroke=0)
            text_fit(c,highlight,right+11,y+h-74-i*15,w*.43-11,size=8)
    else: text_fit(c,'Inclusions to be confirmed',right,y+h-73,w*.43,size=8)
    c.setFillColor(PALE);c.roundRect(x+12,y+12,w-24,83,7,fill=1,stroke=0)
    text_fit(c,'ILLUSTRATIVE BILL & PAYBACK',x+22,y+77,w-44,'Brand-Bold',7,GREEN)
    text_fit(c,'Balanced usage: 50% daytime / 50% evening',x+22,y+64,w-44,size=7,color=MUTED)
    target=p.get('targetBill');after=p.get('billAfterSolar');savings=p.get('monthlySavings');payback=p.get('paybackYears')
    vals=[('BEFORE SOLAR',f"PHP {target:,.0f}" if target is not None else 'Not available'),('AFTER SOLAR',f"PHP {after:,.0f}" if after is not None else 'Not available'),('MONTHLY SAVINGS',f"PHP {savings:,.0f}" if savings is not None else 'Not available'),('SIMPLE PAYBACK',f"{payback:.1f} years" if payback is not None else 'Not available')]
    col=(w-44)/4
    for i,(label,value) in enumerate(vals):
        text_fit(c,label,x+22+i*col,y+47,col-5,'Brand-Bold',6.2,MUTED)
        text_fit(c,value,x+22+i*col,y+30,col-5,'Brand-Bold',9,GREEN)
    text_fit(c,'Monthly energy charges; illustrative only. Actual results will vary.',x+22,y+18,w-44,size=7,color=MUTED)

def detail_page(c,items,page,total):
    c.setFillColor(HexColor('#f7faf5'));c.rect(0,0,PAGE_W,PAGE_H,fill=1,stroke=0)
    c.drawImage(str(ROOT/'public/3es-brand-logo-transparent.png'),30,PAGE_H-63,width=175,height=43,preserveAspectRatio=True,anchor='sw',mask='auto')
    c.setFont('Brand-Bold',7);c.setFillColor(GREEN);c.drawRightString(PAGE_W-30,PAGE_H-35,'DESIGN  /  SUPPLY  /  INSTALL  /  SUPPORT')
    c.setFillColor(DARK);c.setFont('Brand-Bold',22);c.drawString(30,PAGE_H-100,'Package Highlights & Details')
    c.setFillColor(MUTED);c.setFont('Brand',8.5);c.drawString(30,PAGE_H-117,'Thoughtfully selected equipment, carefully installed and supported.')
    text_fit(c,'We prioritize premium-brand wiring and safety devices; brands and ratings are confirmed in your quote.',30,PAGE_H-132,PAGE_W-60,size=7.3,color=MUTED)
    for i,p in enumerate(items):detail_card(c,p,30,PAGE_H-370-i*247,PAGE_W-60,230)
    c.setFillColor(PALE);c.roundRect(30,77,PAGE_W-60,98,8,fill=1,stroke=0)
    text_fit(c,'Understanding your savings estimate',43,157,PAGE_W-86,'Brand-Bold',9,GREEN)
    text_fit(c,'These examples assume a home uses about half its electricity in the day and half in the evening.',43,143,PAGE_W-86,size=7.5,color=MUTED)
    text_fit(c,'We use PHP 16 per kWh and assume typical sunshine, some shade and enough sun to recharge the battery.',43,131,PAGE_W-86,size=7.5,color=MUTED)
    text_fit(c,'The after-solar bill covers estimated energy charges only. Other utility charges may still apply.',43,119,PAGE_W-86,size=7.5,color=MUTED)
    text_fit(c,'Your actual bill and savings will vary with how you use electricity, the weather and your property.',43,107,PAGE_W-86,size=7.5,color=MUTED)
    text_fit(c,'Payback shows how long savings may take to cover the package price; it is not guaranteed.',43,95,PAGE_W-86,size=7.5,color=MUTED)
    text_fit(c,'It excludes maintenance, equipment replacement, financing and changes in electricity rates.',43,83,PAGE_W-86,size=7.5,color=MUTED)
    c.setFillColor(MUTED);c.setFont('Brand',7);c.drawString(30,65,'*Equipment brands, specifications, inclusions and warranty terms are confirmed in your quotation.')
    c.setFont('Brand-Bold',7);c.setFillColor(GREEN);c.drawString(30,38,'sales@3esolarph.com  |  viber.me/639272061608  |  3esolarph.com')
    c.setFont('Brand',7);c.drawRightString(PAGE_W-30,38,f'{page} / {total}');c.showPage()

def render(packages,output,format='summary'):
    c=canvas.Canvas(str(output),pagesize=A4);c.setTitle('3Es Solar Hybrid Packages')
    chunks=[packages[i:i+6] for i in range(0,len(packages),6)]
    details=[packages[i:i+2] for i in range(0,len(packages),2)] if format=='full' else []
    total=len(chunks)+len(details)
    for page,items in enumerate(chunks,1):
        c.setFillColor(HexColor('#f7faf5'));c.rect(0,0,PAGE_W,PAGE_H,fill=1,stroke=0)
        c.drawImage(str(ROOT/'public/3es-brand-logo-transparent.png'),30,PAGE_H-63,width=175,height=43,preserveAspectRatio=True,anchor='sw',mask='auto')
        c.setFont('Brand-Bold',7);c.setFillColor(GREEN);c.drawRightString(PAGE_W-30,PAGE_H-35,'DESIGN  /  SUPPLY  /  INSTALL  /  SUPPORT')
        c.setFillColor(DARK);c.setFont('Brand-Bold',25);c.drawString(30,PAGE_H-112,'Hybrid Solar')
        c.drawString(30,PAGE_H-141,'Packages')
        c.setFillColor(HexColor('#75ae43'));c.roundRect(30,PAGE_H-152,52,4,2,fill=1,stroke=0)
        c.setFillColor(MUTED);c.setFont('Brand',9);c.drawString(30,PAGE_H-173,'Premium components. Careful installation.')
        c.drawString(30,PAGE_H-186,'Energy solutions built around your needs.')
        image_cover(c,ROOT/'public/package-sheet-solar-home.png',305,PAGE_H-205,PAGE_W-335,130)
        c.setFillColor(white);c.setFont('Brand',6);c.drawRightString(PAGE_W-35,PAGE_H-199,'Illustrative image')
        gap=10; width=(PAGE_W-60-gap*2)/3; height=213
        for i,p in enumerate(items): card(c,p,30+(i%3)*(width+gap),PAGE_H-430-(i//3)*(height+12),width,height)
        c.setFillColor(GREEN);c.roundRect(30,87,PAGE_W-60,60,8,fill=1,stroke=0)
        text_fit(c,'Premium quality, thoughtfully delivered.',43,129,PAGE_W-86,'Brand-Bold',10,white)
        text_fit(c,'We prioritize premium-brand wiring and protective devices, selected for quality and reliability.',43,113,PAGE_W-86,size=7.7,color=white)
        text_fit(c,'Design  /  Supply  /  Installation  /  Testing  /  After-sales support',43,99,PAGE_W-86,size=7.4,color=HexColor('#d7e9d8'))
        c.setFillColor(MUTED);c.setFont('Brand',7);c.drawString(30,69,'Estimated pricing, brands and equipment are subject to site assessment and final quotation.')
        c.drawString(30,57,'Warranty terms and final inclusions are confirmed in your quotation.')
        c.setFont('Brand-Bold',7);c.setFillColor(GREEN);c.drawString(30,38,'sales@3esolarph.com  |  viber.me/639272061608  |  3esolarph.com')
        if total>1:c.setFont('Brand',7);c.drawRightString(PAGE_W-30,38,f'{page} / {total}')
        c.showPage()
    for page,items in enumerate(details,len(chunks)+1): detail_page(c,items,page,total)
    c.save()

if __name__=='__main__':
    with open(sys.argv[1],encoding='utf-8') as f: data=json.load(f)
    if not isinstance(data,list) or not 1<=len(data)<=8: raise ValueError('Invalid packages')
    format=sys.argv[3] if len(sys.argv)>3 else 'summary'
    if format not in ('summary','full'): raise ValueError('Invalid sheet format')
    render(data,sys.argv[2],format)
