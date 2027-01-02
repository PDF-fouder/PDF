import json,re,math,unicodedata
exec(open('det_manual.py').read())
V=json.load(open('venues0.json'))
def low(s):return unicodedata.normalize('NFC',s).lower()
DROP=['nhà may','siêu thị việt trà','tháp đôi','khắc đá','chi-kin em','bảo nam','karaoke bali','gym fitnetss','đã truy cập']
out=[];seen=set()
def has(s,*ks):return any(re.search(r'(?<![\w])'+re.escape(k)+r'(?![\w])',s) for k in ks)
for k,n,la,lo,r,c,t,q in V:
    s=low(n+' '+(t or ''))
    if any(d in low(n) for d in DROP) or low(n) in seen:continue
    seen.add(low(n))
    if 'asean' in s:k='food'
    v=dict(k=k,n=n,c=[round(la,6),round(lo,6)],r=r,rc=c)
    d=DET.get(n)
    if k=='food':
        cu='viet'
        if has(s,'hàn quốc','korea','seoul','gogi','dookki','kimbap','gimbab','bunsik','mì cay','mỳ cay','bobibi','jeon-ju','pucha','kim chi','kalbi','chil won','tokki','gung','hachi','gao bbq','xuka','paldo','kv foods'):cu='han'
        elif has(s,'nhật','sushi','yaki','kyodai','japanese','tokyo hotpot','fuji','kimi'):cu='nhat'
        elif has(s,'thái lan','siamese'):cu='thai'
        elif has(s,'trung hoa','trung quốc','zhen dong','tinh gia','vân nam','tiểu long','hulicha','nga én'):cu='trung'
        elif has(s,'banhmee','bánh mì','bánh bao','tào phớ','ăn vặt','bánh tráng','nem chua','xiên'):cu='nhanh'  # 30/12: Đồ ăn nhanh tách khỏi Món Âu
        elif has(s,'pizza','bít tết','steak','american','sang diego','jollibee','3h chicken','flame','burger','grill'):cu='au'
        elif has(s,'chay','vegan'):cu='chay'
        if d and any('Hàn' in x or 'kim chi' in x.lower() for x in d[1]):cu='han'
        dish=[]
        for kw,tag in [('lẩu','Lẩu'),('nướng','Nướng'),('bbq','Nướng'),('grill','Nướng'),('hải sản','Hải sản'),('ốc','Ốc'),('ghẹ','Hải sản'),('cua','Cua/cá đồng'),('gà','Gà'),('chicken','Gà'),('vịt','Vịt/ngan'),('ngan','Vịt/ngan'),('dê','Dê'),('ngựa','Ngựa'),('bò','Bò'),('cá','Cá'),('ba ba','Ba ba/đặc sản'),('ếch','Ếch'),('phở','Phở'),('bún','Bún/miến'),('miến','Bún/miến'),('bánh cuốn','Bánh cuốn'),('cơm','Cơm'),('pizza','Pizza/mì Ý'),('sushi','Sushi'),('mì cay','Mì cay'),('mỳ cay','Mì cay'),('ăn vặt','Ăn vặt'),('nem','Ăn vặt'),('bánh tráng','Ăn vặt'),('buffet','Buffet'),('tiệc đứng','Buffet'),('bia','Bia/nhậu'),('beer','Bia/nhậu'),('nhậu','Bia/nhậu'),('chay','Món chay'),('vegan','Món chay'),('cháo','Cháo'),('kimbap','Kimbap/tokbokki'),('gimbab','Kimbap/tokbokki'),('dookki','Kimbap/tokbokki'),('tiệc cưới','Tiệc cưới/sự kiện'),('sự kiện','Tiệc cưới/sự kiện'),('palace','Tiệc cưới/sự kiện')]:
            if has(s,kw) and tag not in dish:dish.append(tag)
        if not dish:dish={'viet':['Cơm/món Việt'],'han':['Món Hàn'],'nhat':['Món Nhật'],'thai':['Món Thái'],'trung':['Món Hoa'],'au':['Món Âu'],'nhanh':['Ăn vặt'],'chay':['Món chay']}[cu]
        # price band 1:<100 2:100-200 3:200-300 4:300-500 5:>500
        pr=None
        if d and d[0]:
            m=re.findall(r'\d+',d[0].replace('<100','0-100'));hi=int(m[-1]) if m else None
            lo_=int(m[0]) if m else 0
            mid=(lo_+hi)/2 if hi else None
            pr=1 if hi and hi<=100 else 2 if mid and mid<=200 else 3 if mid and mid<=300 else 4 if mid and mid<=500 else 5
        pe=0
        if not pr:
            pe=1
            if has(s,'nhật','sushi','ba ba','hải sản','palace','tiệc cưới','cao cấp','prime','steak','bít tết','hotel','khách sạn','sang','tôm hùm','cua hoàng đế'):pr=4
            elif has(s,'lẩu','nướng','bbq','grill','buffet','gogi','kalbi','dê','ngựa','thái lan','siamese','trung hoa','hotpot'):pr=3
            elif has(s,'phở','bún','bánh cuốn','cháo','cơm','mì','mỳ','miến','ăn vặt','nem','bánh tráng','kimbap','gimbab','bunsik','tokbokki','xôi','bánh mì','bánh','ăn nhanh','bữa sáng','quán ăn nhỏ','gà rán','chè','ốc'):pr=1
            elif has(s,'nhà hàng','restaurant','nhậu','bia','beer','gà','cá','ếch','bò','vịt','ngan','chó','cầy'):pr=2
            else:pr=2
        v['pe']=pe
        v.update(cu=cu,dish=dish,pr=pr)
        sig=list(d[1]) if d and d[1] else []
        v['sig']=sig
        sp=[];atm=d[2] if d else []
        if 'Ấm cúng' in atm:sp.append('Ấm cúng')
        if 'Cao cấp' in atm:sp.append('Sang trọng')
        if 'Lãng mạn' in atm:sp.append('Lãng mạn')
        if 'Yên tĩnh' in atm:sp.append('Yên tĩnh')
        feat=d[4] if d else []
        big = has(s,'palace','tiệc','buffet','tiệc đứng','vườn','garden','big','nhà hàng') and (c>=100 or 'buffet' in s or 'palace' in s)
        if big or 'phòng riêng' in feat:sp.append('Rộng rãi')
        if has(s,'vườn','garden','sân','ven hồ','bờ hồ','sen hồ','sky','sân thượng') or 'sân thượng' in feat:sp.append('Thoáng mát')
        if has(s,'bia','beer','nhậu','nướng','bbq','lẩu') :sp.append('Vui nhộn')
        if has(s,'xưa','dân gian','đồng quê','mộc','tre') :sp.append('Mộc mạc')
        if not sp:sp=['Bình dân'] if pr<=1 else ['Ấm cúng']
        v['sp']=sorted(set(sp),key=sp.index)
        cust=d[3] if d else []
        v['fam']=int('Gia đình' in cust or 'trẻ em' in feat or 'ghế trẻ em' in feat or has(s,'buffet','jollibee','pizza','nhà hàng gia đình','tiệc đứng'))
        v['grp']=int('Rộng rãi' in v['sp'] or 'phòng riêng' in feat or 'buffet' in feat or has(s,'lẩu','nướng','bbq','buffet','palace','tiệc'))
        v['young']=int(cu in('han','nhat','thai','au','nhanh') or 'Sinh viên' in cust or has(s,'chill','sky','food & chill','ăn vặt','mì cay','trà sữa','pizza'))
        v['spicy']=int(has(s,'mì cay','mỳ cay','thái lan','cay','lẩu thái','kim chi','siamese','tokbokki','dookki') or cu in('han','thai') or any('kim chi' in x.lower() or 'lẩu thái' in x.lower() for x in (d[1] if d else [])))
        v['sea']=int(has(s,'hải sản','ốc','ghẹ','sushi','sashimi','tôm','cua','hàu','biển','bánh canh ghẹ') or any(x in ' '.join(sig).lower() for x in ['sashimi','hải sản','tôm']))
        v['alc']=int(has(s,'bia','beer','nhậu'))
        v['odd']=int(has(s,'thịt chó','dê','ngựa','ba ba','ếch','lòng'))
        v['wed']=int('tiệc cưới' in feat or has(s,'palace','sự kiện'))
        v['src']=1 if d else 0
    elif k=='cafe':
        st=[]
        if has(s,'trà sữa','trà trân châu','tea','trà','matcha','yi he','dingtea','hulicha'):st.append('Trà / trà sữa')
        if has(s,'coffee','cà phê','cafe','café','kafe','roastery') :st.append('Cà phê')
        if has(s,'specialty','roastery','lab','nâu đá'):st.append('Specialty')
        if has(s,'kem','cooler','juicy','juice'):st.append('Kem / nước ép')
        v['st']=st or ['Cà phê']
        sp=[]
        if has(s,'garden','vườn','lake','hồ','view','cottage','nhà gỗ','odessa','sunshine','cam bơ'):sp.append('Thoáng mát')
        if has(s,'co-working','dutra','work','lush','life and time','november'):sp.append('Yên tĩnh')
        if has(s,'detié','laika','amor','la vie','11:11','holi','hip','red sun','then','chum','vivu'):sp.append('Ấm cúng')
        if has(s,'karaoke','juicy','oh ngon'):sp.append('Vui nhộn')
        if not sp:sp=['Ấm cúng']
        v['sp']=sp;v['pr']=1 if has(s,'trà sữa','trân châu','kem','điếu','bụi') else 2
        v['young']=1;v['fam']=int(has(s,'garden','vườn','kem','oh ngon','juicy'));v['grp']=int('Thoáng mát' in sp)
    elif k=='fun':
        v['st']=['Karaoke'] if 'karaoke' in s else ['Bi-a / Pickleball'] if has(s,'billiard','pickleball') else ['Vui chơi']
    out.append(v)
# extra parks / culture & cinema
P=json.load(open('../src/pois.json'))
for p in P:
    if p[0]=='cult' and p[1] not in [o['n'] for o in out]:
        if 'Rạp' in p[1]:k='cinema'
        elif any(x in p[1] for x in ['Quảng trường','Hồ','Bảo tàng','Chùa','Nhà hát','Văn hóa','tưởng niệm']):k='park'
        else:continue
        out.append(dict(k=k,n=p[1],c=[p[3],p[4]],r=p[7],rc=p[8] or 0,note=p[2]))
for o in out:
    if o['k']=='park' and 'note' not in o:o['note']=''
import collections;print(collections.Counter(o['k'] for o in out))
json.dump(out,open('../src/venues.json','w'),ensure_ascii=False,separators=(',',':'))
import os;print(os.path.getsize('../src/venues.json'))
f=[o for o in out if o['k']=='food']
print(collections.Counter(o['cu'] for o in f),collections.Counter(o['pr'] for o in f))
for o in f[:12]:print(o)
# --- bổ sung từ quét ảnh Google Maps ---
exec(open('det_img.py').read())
def prc(p):
    import re
    if 'Dưới 100' in p:return 1
    m=re.findall(r'\d+',p)
    if not m:return None
    hi=int(m[1]) if len(m)>1 else int(m[0])
    return 1 if hi<=100 else 2 if hi<=200 else 3 if hi<=300 else 4 if hi<=500 else 5
for v in out:
    d=IMG.get(v['n'])
    if not d or v['k']!='food':continue
    pr,pop,sig,sp,fam,grp,note=d
    v['sig']=sig;v['pop']=pop;v['sp']=list(dict.fromkeys(sp));v['fam']=fam;v['grp']=grp;v['src']=2;v['note']=note;v['prt']=pr
    p=prc(pr)
    if p:v['pr']=p;v['pe']=1 if 'ước' in pr else 0
    if 'CẦN KIỂM TRA' in note:v['chk']=1
json.dump(out,open('../src/venues.json','w'),ensure_ascii=False,separators=(',',':'))
print('img',sum(v.get('src')==2 for v in out))
