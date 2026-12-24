"""Builds knowledge/universities/all.json from the list below. Keeps only sites that answer. Some refuse scripts (403, 405, 429), which still shows the address is right."""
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
GB|Imperial College London|London|www.imperial.ac.uk
GB|University of Warwick|Coventry|warwick.ac.uk
GB|University of Bristol|Bristol|www.bristol.ac.uk
GB|University of Leeds|Leeds|www.leeds.ac.uk
GB|University of Sussex|Brighton|www.sussex.ac.uk
GB|University of Nottingham|Nottingham|www.nottingham.ac.uk
GB|University of Westminster|London|www.westminster.ac.uk
GB|King's College London|London|www.kcl.ac.uk
GB|London School of Economics and Political Science|London|www.lse.ac.uk
GB|University of Sheffield|Sheffield|www.sheffield.ac.uk
GB|University of Birmingham|Birmingham|www.birmingham.ac.uk
GB|University of Southampton|Southampton|www.southampton.ac.uk
GB|Durham University|Durham|www.durham.ac.uk
GB|University of St Andrews|St Andrews|www.st-andrews.ac.uk
GB|Cardiff University|Cardiff|www.cardiff.ac.uk
GB|Queen's University Belfast|Belfast|www.qub.ac.uk
US|Harvard University|Cambridge, Massachusetts|www.harvard.edu
US|Yale University|New Haven, Connecticut|www.yale.edu
US|Princeton University|Princeton, New Jersey|www.princeton.edu
US|Columbia University|New York|www.columbia.edu
US|University of Notre Dame|Notre Dame, Indiana|www.nd.edu
US|Brown University|Providence, Rhode Island|www.brown.edu
US|Washington and Lee University|Lexington, Virginia|www.wlu.edu
US|Duke University|Durham, North Carolina|duke.edu
US|Bowdoin College|Brunswick, Maine|www.bowdoin.edu
US|Amherst College|Amherst, Massachusetts|www.amherst.edu
US|Clark University|Worcester, Massachusetts|www.clarku.edu
US|Berea College|Berea, Kentucky|www.berea.edu
US|Carnegie Mellon University|Pittsburgh, Pennsylvania|www.cmu.edu
US|University of Illinois Urbana-Champaign|Urbana, Illinois|illinois.edu
US|University of Texas at Austin|Austin, Texas|www.utexas.edu
US|University of Washington|Seattle, Washington|www.washington.edu
US|Purdue University|West Lafayette, Indiana|www.purdue.edu
CA|York University|Toronto|www.yorku.ca
CA|University of Manitoba|Winnipeg|umanitoba.ca
CA|McMaster University|Hamilton|www.mcmaster.ca
CA|University of Calgary|Calgary|www.ucalgary.ca
CA|University of Ottawa|Ottawa|www.uottawa.ca
CA|Université de Montréal|Montreal|www.umontreal.ca
CA|Dalhousie University|Halifax|www.dal.ca
CA|Simon Fraser University|Burnaby|www.sfu.ca
AU|UNSW Sydney|Sydney|www.unsw.edu.au
AU|University of Western Australia|Perth|www.uwa.edu.au
AU|University of Adelaide|Adelaide|www.adelaide.edu.au
AU|Macquarie University|Sydney|www.mq.edu.au
AU|Deakin University|Melbourne|www.deakin.edu.au
NZ|Victoria University of Wellington|Wellington|www.wgtn.ac.nz
NZ|Massey University|Palmerston North|www.massey.ac.nz
IE|University College Cork|Cork|www.ucc.ie
DE|Humboldt University of Berlin|Berlin|www.hu-berlin.de
DE|Technical University of Berlin|Berlin|www.tu.berlin
DE|Karlsruhe Institute of Technology|Karlsruhe|www.kit.edu
DE|University of Bonn|Bonn|www.uni-bonn.de
DE|University of Göttingen|Göttingen|www.uni-goettingen.de
DE|TU Dresden|Dresden|tu-dresden.de
FR|École normale supérieure - PSL|Paris|www.ens.psl.eu
FR|ENS de Lyon|Lyon|www.ens-lyon.fr
FR|Institut Polytechnique de Paris|Palaiseau|www.ip-paris.fr
FR|Université Grenoble Alpes|Grenoble|www.univ-grenoble-alpes.fr
FR|University of Bordeaux|Bordeaux|www.u-bordeaux.fr
NL|Radboud University|Nijmegen|www.ru.nl
NL|University of Twente|Enschede|www.utwente.nl
NL|University of Groningen|Groningen|www.rug.nl
NL|Eindhoven University of Technology|Eindhoven|www.tue.nl
NL|Utrecht University|Utrecht|www.uu.nl
NL|Maastricht University|Maastricht|www.maastrichtuniversity.nl
BE|University of Liège|Liège|www.uliege.be
CH|University of Lausanne|Lausanne|www.unil.ch
AT|University of Graz|Graz|www.uni-graz.at
IT|Bocconi University|Milan|www.unibocconi.it
IT|Politecnico di Torino|Turin|www.polito.it
IT|University of Trento|Trento|www.unitn.it
ES|Pompeu Fabra University|Barcelona|www.upf.edu
ES|Complutense University of Madrid|Madrid|www.ucm.es
ES|University of Valencia|Valencia|www.uv.es
PT|NOVA University Lisbon|Lisbon|www.unl.pt
SE|Chalmers University of Technology|Gothenburg|www.chalmers.se
SE|Linköping University|Linköping|liu.se
SE|Umeå University|Umeå|www.umu.se
SE|University of Gothenburg|Gothenburg|www.gu.se
SE|Stockholm University|Stockholm|www.su.se
FI|Tampere University|Tampere|www.tuni.fi
FI|University of Oulu|Oulu|www.oulu.fi
DK|Aalborg University|Aalborg|www.aau.dk
DK|University of Southern Denmark|Odense|www.sdu.dk
PL|AGH University of Krakow|Kraków|www.agh.edu.pl
PL|Warsaw University of Technology|Warsaw|www.pw.edu.pl
CZ|Czech Technical University in Prague|Prague|www.cvut.cz
RO|University of Bucharest|Bucharest|unibuc.ro
LT|Kaunas University of Technology|Kaunas|ktu.edu
GR|Aristotle University of Thessaloniki|Thessaloniki|www.auth.gr
JP|Okinawa Institute of Science and Technology|Onna, Okinawa|www.oist.jp
JP|Nagoya University|Nagoya|en.nagoya-u.ac.jp
JP|Kyushu University|Fukuoka|www.kyushu-u.ac.jp
JP|Waseda University|Tokyo|www.waseda.jp
KR|POSTECH|Pohang|www.postech.ac.kr
KR|UNIST|Ulsan|www.unist.ac.kr
KR|Korea University|Seoul|www.korea.ac.kr
CN|Shanghai Jiao Tong University|Shanghai|en.sjtu.edu.cn
CN|Nanjing University|Nanjing|www.nju.edu.cn
CN|University of Science and Technology of China|Hefei|en.ustc.edu.cn
HK|City University of Hong Kong|Hong Kong|www.cityu.edu.hk
HK|Hong Kong Polytechnic University|Hong Kong|www.polyu.edu.hk
SG|Singapore Management University|Singapore|www.smu.edu.sg
MY|Universiti Kebangsaan Malaysia|Bangi|www.ukm.my
MY|Universiti Teknologi Malaysia|Johor Bahru|www.utm.my
ID|Bandung Institute of Technology|Bandung|www.itb.ac.id
VN|VinUniversity|Hanoi|vinuni.edu.vn
TH|Chiang Mai University|Chiang Mai|www.cmu.ac.th
PH|Ateneo de Manila University|Quezon City|www.ateneo.edu
IN|Indian Institute of Technology Delhi|New Delhi|home.iitd.ac.in
IN|Indian Institute of Technology Madras|Chennai|www.iitm.ac.in
PK|National University of Sciences and Technology|Islamabad|nust.edu.pk
PK|Quaid-i-Azam University|Islamabad|qau.edu.pk
LK|University of Peradeniya|Peradeniya|www.pdn.ac.lk
TR|Koç University|Istanbul|www.ku.edu.tr
TR|Bilkent University|Ankara|w3.bilkent.edu.tr
TR|Sabancı University|Istanbul|www.sabanciuniv.edu
AE|American University of Sharjah|Sharjah|www.aus.edu
IL|Technion - Israel Institute of Technology|Haifa|www.technion.ac.il
IL|Tel Aviv University|Tel Aviv|english.tau.ac.il
ZA|University of Pretoria|Pretoria|www.up.ac.za
ZA|University of Johannesburg|Johannesburg|www.uj.ac.za
ZA|University of KwaZulu-Natal|Durban|ukzn.ac.za
KE|Kenyatta University|Nairobi|www.ku.ac.ke
NG|University of Lagos|Lagos|unilag.edu.ng
GH|Kwame Nkrumah University of Science and Technology|Kumasi|www.knust.edu.gh
TZ|University of Dar es Salaam|Dar es Salaam|www.udsm.ac.tz
MU|University of Mauritius|Moka|www.uom.ac.mu
SN|Cheikh Anta Diop University|Dakar|www.ucad.sn
TN|University of Tunis El Manar|Tunis|utm.rnu.tn
ZM|University of Zambia|Lusaka|www.unza.zm
BW|University of Botswana|Gaborone|www.ub.bw
NA|University of Namibia|Windhoek|www.unam.edu.na
AR|National University of La Plata|La Plata|unlp.edu.ar
AR|National University of Córdoba|Córdoba|www.unc.edu.ar
BR|Federal University of Rio de Janeiro|Rio de Janeiro|ufrj.br
CO|National University of Colombia|Bogotá|unal.edu.co
CR|University of Costa Rica|San José|www.ucr.ac.cr
UY|University of the Republic|Montevideo|udelar.edu.uy
EC|San Francisco University of Quito|Quito|www.usfq.edu.ec
TT|University of the West Indies, St Augustine|St Augustine|sta.uwi.edu
GE|Tbilisi State University|Tbilisi|www.tsu.ge
UZ|National University of Uzbekistan|Tashkent|nuu.uz
KG|American University of Central Asia|Bishkek|auca.kg
MN|National University of Mongolia|Ulaanbaatar|www.num.edu.mn
KH|Royal University of Phnom Penh|Phnom Penh|www.rupp.edu.kh
RS|University of Novi Sad|Novi Sad|www.uns.ac.rs
US|California Institute of Technology|Pasadena, California|www.caltech.edu
US|University of Pennsylvania|Philadelphia, Pennsylvania|www.upenn.edu
US|Cornell University|Ithaca, New York|www.cornell.edu
US|Johns Hopkins University|Baltimore, Maryland|www.jhu.edu
US|University of Chicago|Chicago, Illinois|www.uchicago.edu
US|Northwestern University|Evanston, Illinois|www.northwestern.edu
US|University of California, Los Angeles|Los Angeles, California|www.ucla.edu
US|University of California, San Diego|San Diego, California|ucsd.edu
US|New York University|New York, New York|www.nyu.edu
US|Pennsylvania State University|University Park, Pennsylvania|www.psu.edu
US|Boston University|Boston, Massachusetts|www.bu.edu
FR|Université PSL|Paris|psl.eu
DE|Freie Universität Berlin|Berlin|www.fu-berlin.de
GB|Queen Mary University of London|London|www.qmul.ac.uk
AU|University of Technology Sydney|Sydney|www.uts.edu.au
AU|RMIT University|Melbourne|www.rmit.edu.au
JP|Institute of Science Tokyo|Tokyo|www.isct.ac.jp
KR|Sungkyunkwan University|Seoul|www.skku.edu
US|University of Wisconsin-Madison|Madison, Wisconsin|www.wisc.edu
US|University of California, San Francisco|San Francisco, California|www.ucsf.edu
US|University of North Carolina at Chapel Hill|Chapel Hill, North Carolina|www.unc.edu
US|Washington University in St. Louis|St. Louis, Missouri|washu.edu
US|University of Minnesota Twin Cities|Minneapolis, Minnesota|twin-cities.umn.edu
US|University of Southern California|Los Angeles, California|www.usc.edu
US|University of California, Davis|Davis, California|www.ucdavis.edu
US|University of Maryland, College Park|College Park, Maryland|umd.edu
US|University of Colorado Boulder|Boulder, Colorado|www.colorado.edu
US|Ohio State University|Columbus, Ohio|www.osu.edu
US|Vanderbilt University|Nashville, Tennessee|www.vanderbilt.edu
US|Dartmouth College|Hanover, New Hampshire|home.dartmouth.edu
US|Rice University|Houston, Texas|www.rice.edu
SE|Karolinska Institute|Stockholm|ki.se
IL|Weizmann Institute of Science|Rehovot|www.weizmann.ac.il
"""
rows = [line.split("|") for line in LIST.strip().splitlines()]
def answers(host, wait=9):
    r = subprocess.run(["curl", "-sSL", "-m", str(wait), "-o", "/dev/null", "-w", "%{http_code}", "-A", "Mozilla/5.0 (link check)", f"https://{host}/"], capture_output=True, text=True)
    return r.stdout.strip()[-3:]
def slug(s):
    s = unicodedata.normalize("NFD", s.lower().replace("ı", "i")).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")
today = datetime.date.today().isoformat()
with cf.ThreadPoolExecutor(24) as pool:
    codes = list(pool.map(answers, [r[3] for r in rows]))
# A slow site is not a dead site, so try the failures again with fewer at once and more time.
failed = [i for i, code in enumerate(codes) if code == "000" or code[0] == "5"]
with cf.ThreadPoolExecutor(8) as pool:
    for i, code in zip(failed, pool.map(lambda i: answers(rows[i][3], 20), failed)):
        codes[i] = code
path = pathlib.Path(__file__).parent.parent / "knowledge/universities/all.json"
before = {u["id"]: u for u in json.loads(path.read_text())} if path.exists() else {}
out, dropped = [], []
for (country, name, city, host), code in zip(rows, codes):
    if code == "000" and slug(name) in before:  # no answer today: keep the old record and its old check date
        out.append(before[slug(name)])
        continue
    if code not in ("200", "202", "301", "403", "405", "429"):
        dropped.append(f"{name} ({code})")
        continue
    url = f"https://{host}/"
    # Keep what was added by hand (tuition, notes and their sources); only the website source is renewed.
    old = before.get(slug(name), {})
    more = [s for s in old.get("sources", []) if s["url"] not in (url, old.get("url"))]
    out.append({**old, **dict(id=slug(name), name=name, country=country, city=city, url=url, sources=[dict(url=url, title=f"{name} website", kind="official", checked=today)] + more)})
path.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n")
print(len(out), "kept;", len(dropped), "dropped:", "; ".join(dropped))
