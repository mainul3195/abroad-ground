"""Builds knowledge/universities/all.json from the list below. Keeps only sites that answer. Some refuse scripts (403), which still shows the address is right."""
import concurrent.futures as cf, datetime, json, pathlib, re, ssl, subprocess, unicodedata
LIST = """
GB|University of Oxford|Oxford|www.ox.ac.uk
GB|University of Cambridge|Cambridge|www.cam.ac.uk
GB|University of Edinburgh|Edinburgh|www.ed.ac.uk
GB|University College London|London|www.ucl.ac.uk
GB|University of Manchester|Manchester|www.manchester.ac.uk
GB|University of Glasgow|Glasgow|www.gla.ac.uk
US|Massachusetts Institute of Technology|Cambridge, Massachusetts|web.mit.edu
US|Stanford University|Stanford, California|www.stanford.edu
US|University of California, Berkeley|Berkeley, California|www.berkeley.edu
US|University of Michigan|Ann Arbor, Michigan|umich.edu
US|Georgia Institute of Technology|Atlanta, Georgia|www.gatech.edu
US|Arizona State University|Tempe, Arizona|www.asu.edu
CA|University of Toronto|Toronto|www.utoronto.ca
CA|University of British Columbia|Vancouver|www.ubc.ca
CA|McGill University|Montreal|www.mcgill.ca
CA|University of Alberta|Edmonton|www.ualberta.ca
CA|University of Waterloo|Waterloo|uwaterloo.ca
AU|University of Melbourne|Melbourne|www.unimelb.edu.au
AU|Australian National University|Canberra|www.anu.edu.au
AU|University of Sydney|Sydney|www.sydney.edu.au
AU|Monash University|Melbourne|www.monash.edu
AU|University of Queensland|Brisbane|www.uq.edu.au
NZ|University of Auckland|Auckland|www.auckland.ac.nz
NZ|University of Otago|Dunedin|www.otago.ac.nz
NZ|University of Canterbury|Christchurch|www.canterbury.ac.nz
IE|Trinity College Dublin|Dublin|www.tcd.ie
IE|University College Dublin|Dublin|www.ucd.ie
IE|University of Galway|Galway|www.universityofgalway.ie
DE|Technical University of Munich|Munich|www.tum.de
DE|Heidelberg University|Heidelberg|www.uni-heidelberg.de
DE|LMU Munich|Munich|www.lmu.de
DE|RWTH Aachen University|Aachen|www.rwth-aachen.de
DE|University of Freiburg|Freiburg|uni-freiburg.de
FR|Université Paris-Saclay|Gif-sur-Yvette|www.universite-paris-saclay.fr
FR|Sorbonne University|Paris|www.sorbonne-universite.fr
FR|Sciences Po|Paris|www.sciencespo.fr
FR|University of Strasbourg|Strasbourg|www.unistra.fr
NL|Delft University of Technology|Delft|www.tudelft.nl
NL|University of Amsterdam|Amsterdam|www.uva.nl
NL|Wageningen University|Wageningen|www.wur.nl
NL|Leiden University|Leiden|www.universiteitleiden.nl
BE|KU Leuven|Leuven|www.kuleuven.be
BE|Ghent University|Ghent|www.ugent.be
BE|UCLouvain|Louvain-la-Neuve|www.uclouvain.be
CH|ETH Zurich|Zurich|ethz.ch
CH|EPFL|Lausanne|www.epfl.ch
CH|University of Zurich|Zurich|www.uzh.ch
CH|University of Geneva|Geneva|www.unige.ch
AT|University of Vienna|Vienna|www.univie.ac.at
AT|TU Wien|Vienna|www.tuwien.at
AT|University of Innsbruck|Innsbruck|www.uibk.ac.at
SE|Lund University|Lund|www.lunduniversity.lu.se
SE|KTH Royal Institute of Technology|Stockholm|www.kth.se
SE|Uppsala University|Uppsala|www.uu.se
NO|University of Oslo|Oslo|www.uio.no
NO|NTNU|Trondheim|www.ntnu.edu
NO|University of Bergen|Bergen|www.uib.no
DK|University of Copenhagen|Copenhagen|www.ku.dk
DK|Technical University of Denmark|Kongens Lyngby|www.dtu.dk
DK|Aarhus University|Aarhus|www.au.dk
FI|University of Helsinki|Helsinki|www.helsinki.fi
FI|Aalto University|Espoo|www.aalto.fi
FI|University of Turku|Turku|www.utu.fi
IT|University of Bologna|Bologna|www.unibo.it
IT|Politecnico di Milano|Milan|www.polimi.it
IT|University of Padua|Padua|www.unipd.it
IT|Sapienza University of Rome|Rome|www.uniroma1.it
HU|Eötvös Loránd University|Budapest|www.elte.hu
HU|University of Szeged|Szeged|u-szeged.hu
HU|University of Debrecen|Debrecen|unideb.hu
ES|University of Barcelona|Barcelona|web.ub.edu
ES|Autonomous University of Madrid|Madrid|www.uam.es
ES|University of Granada|Granada|www.ugr.es
PT|University of Lisbon|Lisbon|www.ulisboa.pt
PT|University of Porto|Porto|www.up.pt
PT|University of Coimbra|Coimbra|www.uc.pt
PL|University of Warsaw|Warsaw|en.uw.edu.pl
PL|Jagiellonian University|Kraków|en.uj.edu.pl
CZ|Charles University|Prague|cuni.cz
CZ|Masaryk University|Brno|www.muni.cz
EE|University of Tartu|Tartu|ut.ee
EE|Tallinn University of Technology|Tallinn|taltech.ee
LV|University of Latvia|Riga|www.lu.lv
LT|Vilnius University|Vilnius|www.vu.lt
GR|National and Kapodistrian University of Athens|Athens|www.uoa.gr
RO|Babeș-Bolyai University|Cluj-Napoca|www.ubbcluj.ro
SK|Comenius University|Bratislava|uniba.sk
SI|University of Ljubljana|Ljubljana|www.uni-lj.si
JP|University of Tokyo|Tokyo|www.u-tokyo.ac.jp
JP|Kyoto University|Kyoto|www.kyoto-u.ac.jp
JP|Osaka University|Osaka|www.osaka-u.ac.jp
JP|Tohoku University|Sendai|www.tohoku.ac.jp
KR|Seoul National University|Seoul|www.snu.ac.kr
KR|KAIST|Daejeon|www.kaist.ac.kr
KR|Yonsei University|Seoul|www.yonsei.ac.kr
CN|Tsinghua University|Beijing|www.tsinghua.edu.cn
CN|Peking University|Beijing|english.pku.edu.cn
CN|Zhejiang University|Hangzhou|www.zju.edu.cn
CN|Fudan University|Shanghai|www.fudan.edu.cn
HK|University of Hong Kong|Hong Kong|www.hku.hk
HK|Hong Kong University of Science and Technology|Hong Kong|hkust.edu.hk
HK|Chinese University of Hong Kong|Hong Kong|www.cuhk.edu.hk
TW|National Taiwan University|Taipei|www.ntu.edu.tw
TW|National Tsing Hua University|Hsinchu|www.nthu.edu.tw
SG|National University of Singapore|Singapore|nus.edu.sg
SG|Nanyang Technological University|Singapore|www.ntu.edu.sg
MY|Universiti Malaya|Kuala Lumpur|www.um.edu.my
MY|Universiti Putra Malaysia|Serdang|www.upm.edu.my
MY|Universiti Sains Malaysia|Penang|www.usm.my
TH|Chulalongkorn University|Bangkok|www.chula.ac.th
TH|Mahidol University|Nakhon Pathom|mahidol.ac.th
TH|Asian Institute of Technology|Pathum Thani|ait.ac.th
VN|Vietnam National University, Hanoi|Hanoi|vnu.edu.vn
ID|University of Indonesia|Depok|www.ui.ac.id
ID|Gadjah Mada University|Yogyakarta|ugm.ac.id
PH|University of the Philippines|Quezon City|up.edu.ph
IN|Indian Institute of Science|Bengaluru|iisc.ac.in
IN|Indian Institute of Technology Bombay|Mumbai|www.iitb.ac.in
IN|University of Delhi|Delhi|www.du.ac.in
BD|University of Dhaka|Dhaka|www.du.ac.bd
BD|BUET|Dhaka|www.buet.ac.bd
PK|Lahore University of Management Sciences|Lahore|lums.edu.pk
LK|University of Colombo|Colombo|cmb.ac.lk
NP|Tribhuvan University|Kathmandu|www.tu.edu.np
TR|Middle East Technical University|Ankara|www.metu.edu.tr
TR|Boğaziçi University|Istanbul|bogazici.edu.tr
TR|Istanbul Technical University|Istanbul|www.itu.edu.tr
SA|King Abdullah University of Science and Technology|Thuwal|www.kaust.edu.sa
SA|King Fahd University of Petroleum and Minerals|Dhahran|www.kfupm.edu.sa
SA|King Saud University|Riyadh|ksu.edu.sa
AE|Khalifa University|Abu Dhabi|www.ku.ac.ae
AE|MBZUAI|Abu Dhabi|mbzuai.ac.ae
AE|United Arab Emirates University|Al Ain|www.uaeu.ac.ae
QA|Qatar University|Doha|www.qu.edu.qa
QA|Hamad Bin Khalifa University|Doha|www.hbku.edu.qa
OM|Sultan Qaboos University|Muscat|www.squ.edu.om
KW|Kuwait University|Kuwait City|www.ku.edu.kw
BN|Universiti Brunei Darussalam|Bandar Seri Begawan|ubd.edu.bn
JO|University of Jordan|Amman|www.ju.edu.jo
LB|American University of Beirut|Beirut|www.aub.edu.lb
IL|Hebrew University of Jerusalem|Jerusalem|en.huji.ac.il
EG|Cairo University|Giza|cu.edu.eg
EG|American University in Cairo|New Cairo|www.aucegypt.edu
EG|Alexandria University|Alexandria|alexu.edu.eg
ZA|University of Cape Town|Cape Town|www.uct.ac.za
ZA|University of the Witwatersrand|Johannesburg|www.wits.ac.za
ZA|Stellenbosch University|Stellenbosch|www.su.ac.za
KE|University of Nairobi|Nairobi|www.uonbi.ac.ke
GH|University of Ghana|Accra|www.ug.edu.gh
NG|University of Ibadan|Ibadan|www.ui.edu.ng
UG|Makerere University|Kampala|www.mak.ac.ug
RW|University of Rwanda|Kigali|ur.ac.rw
ET|Addis Ababa University|Addis Ababa|www.aau.edu.et
MA|Mohammed V University|Rabat|www.um5.ac.ma
BR|University of São Paulo|São Paulo|www5.usp.br
BR|State University of Campinas|Campinas|unicamp.br
AR|University of Buenos Aires|Buenos Aires|www.uba.ar
MX|National Autonomous University of Mexico|Mexico City|www.unam.mx
MX|Tecnológico de Monterrey|Monterrey|tec.mx
CL|Pontifical Catholic University of Chile|Santiago|www.uc.cl
CL|University of Chile|Santiago|uchile.cl
CO|University of the Andes|Bogotá|www.uniandes.edu.co
PE|Pontifical Catholic University of Peru|Lima|www.pucp.edu.pe
KZ|Nazarbayev University|Astana|nu.edu.kz
AZ|ADA University|Baku|www.ada.edu.az
RU|Lomonosov Moscow State University|Moscow|www.msu.ru
IS|University of Iceland|Reykjavik|english.hi.is
LU|University of Luxembourg|Esch-sur-Alzette|www.uni.lu
MT|University of Malta|Msida|www.um.edu.mt
CY|University of Cyprus|Nicosia|www.ucy.ac.cy
HR|University of Zagreb|Zagreb|www.unizg.hr
BG|Sofia University|Sofia|www.uni-sofia.bg
RS|University of Belgrade|Belgrade|bg.ac.rs
UA|Taras Shevchenko National University of Kyiv|Kyiv|knu.ua
FJ|University of the South Pacific|Suva|www.usp.ac.fj
JM|University of the West Indies, Mona|Kingston|www.mona.uwi.edu
"""
rows = [line.split("|") for line in LIST.strip().splitlines()]
def answers(host):
    r = subprocess.run(["curl", "-sSL", "-m", "9", "-o", "/dev/null", "-w", "%{http_code}", "-A", "Mozilla/5.0 (link check)", f"https://{host}/"], capture_output=True, text=True)
    return r.stdout.strip()[-3:]
def slug(s):
    s = unicodedata.normalize("NFD", s.lower().replace("ı", "i")).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")
today = datetime.date.today().isoformat()
with cf.ThreadPoolExecutor(24) as pool:
    codes = list(pool.map(answers, [r[3] for r in rows]))
out, dropped = [], []
for (country, name, city, host), code in zip(rows, codes):
    if code not in ("200", "202", "301", "403"):
        dropped.append(f"{name} ({code})")
        continue
    url = f"https://{host}/"
    out.append(dict(id=slug(name), name=name, country=country, city=city, url=url, sources=[dict(url=url, title=f"{name} website", kind="official", checked=today)]))
path = pathlib.Path(__file__).parent.parent / "knowledge/universities/all.json"
path.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n")
print(len(out), "kept;", len(dropped), "dropped:", "; ".join(dropped))
