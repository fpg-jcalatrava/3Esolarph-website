import json, sys
from pathlib import Path
from decimal import Decimal, ROUND_HALF_UP
from xml.sax.saxutils import escape
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor, white
from reportlab.platypus import Paragraph, Table, TableStyle
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
ROOT=Path(__file__).parent
D=HexColor('#082b20'); G=HexColor('#00613e'); L=HexColor('#c4ed48'); M=HexColor('#526e61'); PALE=HexColor('#eff5f1'); CAL=HexColor('#eaf3e4')
W,H=A4; X=44; WIDTH=W-88

def generate(d,out):
    if not d.get('confirmed'): raise ValueError('Project must be confirmed')
    for k in ['customer','site','inverters','panel_count','panel_watts','battery_count','selling_price','payment_percent','warranties']:
        if k not in d: raise ValueError('Missing '+k)
    if not d['inverters'] or any(not a.get('model') or not a.get('brand') or a['quantity']<1 or a['kw']<=0 for a in d['inverters']): raise ValueError('Confirm inverter specifications')
    if d['panel_count']<1 or d['panel_watts']<=0 or d['battery_count']<0: raise ValueError('Invalid equipment quantities')
    if d['battery_count'] and (not d.get('battery_model') or d.get('battery_ah',0)<=0 or d.get('battery_voltage',0)<=0): raise ValueError('Confirm battery model and specifications')
    price=Decimal(str(d['selling_price'])); share=Decimal(str(d['payment_percent']))
    if price<=0 or not 0<=share<=100: raise ValueError('Invalid commercial terms')
    first=(price*share/100).quantize(Decimal('.01'),rounding=ROUND_HALF_UP)
    kw=sum(a['kw']*a['quantity'] for a in d['inverters']); pv=d['panel_count']*d['panel_watts']/1000; b=d['battery_count']; kwh=b*d.get('battery_ah',0)*d.get('battery_voltage',0)/1000
    initial=d.get('stage')=='INITIAL'; typ=d.get('system_type','Hybrid' if b else 'Grid-tied'); money=lambda x:'PHP '+format(x,',.2f').removesuffix('.00')
    c=canvas.Canvas(str(out),pagesize=A4); c.setTitle(f'{kw:g} kW {typ} Solar Energy System Proposal'); logo=ImageReader(str(ROOT/'logo.png'))
    def rect(x,y,w,h,col,r=0):
        c.setFillColor(col); (c.roundRect(x,H-y-h,w,h,r,fill=1,stroke=0) if r else c.rect(x,H-y-h,w,h,fill=1,stroke=0))
    def text(s,x,y,size=10,color=D,bold=False):
        c.setFillColor(color); c.setFont('Helvetica-Bold' if bold else 'Helvetica',size); c.drawString(x,H-y-size,s)
    def para(s,y,size=10,color=D,bold=False,x=X,w=WIDTH):
        p=Paragraph(escape(str(s)),ParagraphStyle('p',fontName='Helvetica-Bold' if bold else 'Helvetica',fontSize=size,leading=size*1.4,textColor=color)); _,h=p.wrap(w,H); p.drawOn(c,x,H-y-h); return y+h
    def table(y,headers,rows,widths):
        def cell(s,head=False): return Paragraph(escape(str(s)),ParagraphStyle('t',fontName='Helvetica-Bold' if head else 'Helvetica',fontSize=8,leading=11,textColor=white if head else D))
        t=Table([[cell(v,True) for v in headers]]+[[cell(v) for v in row] for row in rows],colWidths=[WIDTH*v for v in widths]); t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),D),('ROWBACKGROUNDS',(0,1),(-1,-1),[PALE,white]),('VALIGN',(0,0),(-1,-1),'MIDDLE'),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),7),('LEFTPADDING',(0,0),(-1,-1),8)])); _,h=t.wrap(WIDTH,H); t.drawOn(c,X,H-y-h); return y+h+12
    def header(num,section,title,sub):
        rect(0,0,W,8,D); c.drawImage(logo,X, H-58,159,53,mask='auto'); text('INITIAL PROPOSAL' if initial else 'FINAL PROPOSAL',425,31,7,G,True); rect(X,65,WIDTH,.6,PALE); text(f'{num-1:02}   /   {section}',X,85,8,G,True); y=para(title,104,22,D,True); return para(sub,y+8,10,M)+18
    def footer(num,y):
        if y>780: raise ValueError('Proposal content exceeds page capacity; shorten fields')
        rect(X,794,WIDTH,.6,PALE); text('3Es Solar Energy Solutions and Services  |  Package proposal',X,801,7,M); text(f'{num:02} / 05',W-78,801,7,M,True); c.showPage()
    def callout(y,title,body):
        rect(X,y,WIDTH,66,CAL,8); rect(X,y,4,66,HexColor('#85b51b'),2); text(title,X+16,y+10,10,G,True); end=para(body,y+25,9,D,x=X+16,w=WIDTH-32); 
        if end>y+64: raise ValueError('Callout overflow')
        return y+78
    rect(0,0,W,H,D); c.setFillColor(HexColor('#0b3929')); c.circle(W+40,H-90,220,fill=1,stroke=0)
    for y in range(308,730,46): rect(0,y,W,.6,HexColor('#1a4935'))
    rect(X,56,220,66,white,10); c.drawImage(logo,X+20,H-119,180,60,mask='auto'); text(('INITIAL PROPOSAL  /  ' if initial else 'FINAL PROPOSAL  /  ')+typ.upper(),X,176,10,L,True)
    y=para(f'{kw:g} kW {typ}\nSolar Energy System Proposal'.replace('\n',' '),215,32,white,True,w=480); para('Premium solar, thoughtfully planned for your energy needs and the years ahead.',y+22,12,HexColor('#bed0c6'),w=470)
    para('Prepared for: '+d['customer']+' | '+d['site'],470,11,white,w=480)
    rect(X,620,92,4,L,2)
    metrics=[(f'{kw:g} kW','INVERTER'),(f'{pv:.2f} kWp','SOLAR ARRAY')]+([(f'{kwh:.1f} kWh','NOMINAL BATTERY')] if b else [])
    for i,(v,l) in enumerate(metrics): text(v,X+i*175,648,17,white,True); text(l,X+i*175,676,8,HexColor('#bed0c6'),True)
    text('INITIAL ESTIMATE: SUBJECT TO SITE ASSESSMENT AND FINAL APPROVAL' if initial else 'EQUIPMENT SELECTION AND SITE REQUIREMENTS SUBJECT TO APPROVAL',X,750,8,HexColor('#bed0c6')); text('3esolarph.com   |   sales@3esolarph.com',X,779,8,HexColor('#bed0c6')); c.showPage()
    y=header(2,'SYSTEM OVERVIEW',f'A complete {typ.lower()} solar package','Designed around your needs, with quality equipment and support from a team that stays with you.')
    rows=[('Inverter', '; '.join(f"{a['quantity']} x {a['kw']:g} kW {a['brand']}" for a in d['inverters'])),('Solar panels',f"{d['panel_count']} x {d['panel_watts']} W ({pv:.2f} kWp total)")]
    if b: rows.append(('Battery storage',f"{b} x {d['battery_voltage']} V, {d['battery_ah']} Ah ({kwh:.1f} kWh nominal)"))
    rows += [('System type',typ),('Service scope','Installation, testing and commissioning')]; y=table(y,['COMPONENT','PROPOSED SPECIFICATION'],rows,[.33,.67]); y=callout(y,'One system, designed around your property','Final design depends on the site, approved equipment and electrical connection.'+(' Usable battery energy is lower than nominal capacity.' if b else ''))
    y=para('What is included',y,13,D,True)+7
    for i,s in enumerate(['Thoughtful design - We consider your electricity needs, property and equipment selection.','Quality installation - Mounting, wiring and protection selected for the system and site.','Commissioning - Electrical connection, configuration, testing and customer orientation.','After-sales support - Guidance and assistance with applicable warranty claims.'],1):
        text(f'{i:02}',X,y,9,G,True); y=para(s,y,10,x=X+25,w=WIDTH-25)+9
    footer(2,y)
    y=header(3,'EQUIPMENT SELECTION','Quality, chosen together','Equipment models and applicable warranties are subject to final approval and availability.')
    rows=[(f"{a['quantity']} x {a['brand']}",a['model'],f"{a['kw']:g} kW each") for a in d['inverters']]; y=table(y,['INVERTER','MODEL','CAPACITY'],rows,[.26,.49,.25]);
    if b: y=table(y,['BATTERY','PROPOSED MODEL'],[(f'{b} unit(s)',d['battery_model'])],[.33,.67])
    y=callout(y,'A considered choice for lasting value',('Your proposed inverter and battery share the same brand, supporting an integrated equipment selection. Compatibility and operating limits will still be verified.' if d.get('same_brand') and b else 'We select equipment with compatibility, dependable operation and your energy needs in mind. Final compatibility and operating limits will be verified.'))
    y=para('Warranty and after-sales',y,13,D,True)+8; y=table(y,['COVERAGE','CURRENT PACKAGE INFORMATION'],[(k,v) for k,v in d['warranties'].items() if b or 'battery' not in k.lower()],[.38,.62]); y=para('Coverage is subject to selected products, manufacturer terms and installation conditions.',y,9,M)+12; y=para('Before installation',y,13,D,True)+7; y=para('We review your needs, roof space, panel layout and electrical connection, and design the installation for applicable standards and site requirements. Site-specific additions require your approval.',y,10); footer(3,y)
    y=header(4,'INVESTMENT AND PAYMENTS','Straightforward payment milestones','This initial estimate is subject to site assessment and a final proposal.' if initial else 'The confirmed package includes the scope described in this proposal.')
    y=table(y,['PACKAGE','TOTAL PRICE'],[(f'{kw:g} kW {typ} package',money(price))],[.6,.4]); y=para('Payment schedule  |  '+money(price),y,13,D,True)+8
    y=table(y,['PAYMENT MILESTONE','SHARE','AMOUNT'],[('Upon acceptance of the proposal',f'{share:g}%',money(first)),('Upon complete delivery of the system',f'{100-share:g}%',money(price-first)),('Total','100%',money(price))],[.57,.11,.32]); y=para('Installation and commissioning are included. Their schedule will be agreed in the final quotation. Prices are complete package prices, not component-level costing.',y,9,M)+15
    y=para(d.get('tax_note','VAT treatment subject to confirmation.'),y,9,M)+15
    rect(X,y,WIDTH,58,PALE,7); text("LET'S PLAN YOUR SOLAR SYSTEM",X+12,y+10,9,G,True); para('sales@3esolarph.com  |  viber.me/639272061608  |  3esolarph.com',y+27,8,x=X+12,w=WIDTH-24); footer(4,y+58)
    estimate=d.get('solar_estimate')
    sample=bool(isinstance(estimate,dict) and estimate.get('illustrative'))
    y=header(5,'YOUR SOLAR INVESTMENT','A smarter way to manage energy costs','Sample illustration of what this package can provide. Actual figures depend on the customer\'s electricity bill, usage, and the system parameters.' if sample else 'Your solar system is an investment in lower electricity costs and long-term energy confidence.')
    if estimate:
        before=Decimal(str(estimate['bill'])); after=Decimal(str(estimate['estimatedBill'])); savings=Decimal(str(estimate['monthlySavings']))
        payback=(price/(savings*12)) if savings>0 else None
        y=table(y,['SAMPLE MONTHLY ELECTRICITY' if sample else 'YOUR MONTHLY ELECTRICITY','ESTIMATED AMOUNT'],[(('Sample monthly bill' if sample else 'Before solar'),money(before)),(('Estimated bill after solar' if sample else 'After solar'),money(after)),('Estimated monthly savings',money(savings)),('Estimated annual savings',money(savings*12))],[.58,.42])
        payback_label=(f'{payback:.1f} years' if payback is not None else 'Not available')
        y=callout(y,('Sample investment recovery: ' if sample else 'Estimated investment recovery: ')+payback_label,'A simple estimate of system price divided by annual sample savings. Actual recovery depends on the customer\'s electricity bill, usage, and the system parameters.' if sample else 'A simple estimate of system price divided by annual electricity savings. Actual recovery will depend on your bills and system performance.')
        y=para('A long-term view',y,13,D,True)+7
        y=para(('Illustrative sample savings over 5 years: ' if sample else 'Illustrative savings over 5 years: ')+money(savings*60)+'; over 10 years: '+money(savings*120)+'. These are gross electricity savings before system cost and future expenses.',y,10)+12
        y=para('How this sample was prepared' if sample else 'How this estimate was prepared',y,13,D,True)+7
        y=para((f"This sample illustration uses a sample monthly bill of {money(before)}, an electricity rate of PHP {estimate['rate']:.2f}/kWh, {estimate['daytime']:g}% daytime use, {estimate['sun']:g} peak sun hours, {estimate['performance']:g}% system performance and {estimate['shade']:g}% shading loss. It is not the customer's bill." if sample else f"Based on an estimated monthly bill of {money(before)}, an electricity rate of PHP {estimate['rate']:.2f}/kWh, {estimate['daytime']:g}% daytime use, {estimate['sun']:g} peak sun hours, {estimate['performance']:g}% system performance and {estimate['shade']:g}% shading loss."),y,9,M)+9
        y=para('Actual figures depend on the customer\'s electricity bill, usage, and the system parameters. Weather, roof conditions and utility charges also affect results. The sample includes a small grid import and excludes export credits, fixed charges, rate changes, financing, maintenance, equipment replacement and degradation. Savings and payback are not guaranteed.' if sample else 'Actual results depend on weather, roof conditions, electricity use and utility charges. The estimate includes a small grid import and excludes export credits, fixed charges, rate changes, financing, maintenance, equipment replacement and degradation. Savings and payback are not guaranteed.',y,9,M)+8
    else:
        y=callout(y,'A personal savings assessment','We can prepare an estimated electricity bill and investment recovery once we review your electricity bill and usage pattern.')
        y=para('A system designed for your needs',y,13,D,True)+7
        y=para('Your actual savings will depend on electricity use, sunlight, site conditions, equipment performance and your utility tariff. We will use your information to help you understand the opportunity before you decide.',y,10)+12
    footer(5,y); c.save()
if __name__=='__main__': generate(json.loads(Path(sys.argv[1]).read_text()),sys.argv[2])
