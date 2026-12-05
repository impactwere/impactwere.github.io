# Información nutricional normalizada de AJ7. Cada número sale de la fuente indicada; lo que no aparece es None.
# Tupla de macros: (kJ, kcal, grasas, saturadas, hidratos, azúcares, fibra, proteínas, sal)
_ = None
D = {}
AJ7 = 'ficha AJ7'

def M(i, rac=None, ud='g', txt=None, p100=None, prac=None, cacito=_, nrac=_, tomar=_, sabor=_, fuente=AJ7, url=_, nota='', activos=(), base='100 g'):
    """Producto con tabla de macros. rac = gramos (o ml) de una ración."""
    D[i] = dict(tipo='macros', rac=rac, ud=ud, txt=txt, p100=p100, prac=prac, cacito=cacito, nrac=nrac, tomar=tomar,
                sabor=sabor, fuente=fuente, url=url, nota=nota, activos=list(activos), base=base)

def S(i, txt, activos=(), tomar=_, fuente=AJ7, url=_, nota='', nrac=_, p100=_, prac=_):
    """Cápsulas, comprimidos, viales: lo que lleva cada toma (y sus macros si la fuente los da)."""
    D[i] = dict(tipo='dosis', txt=txt, activos=list(activos), tomar=tomar, fuente=fuente, url=url, nota=nota, nrac=nrac, p100=p100, prac=prac)

def X(i, nota):
    D[i] = dict(tipo='sin_dato', nota=nota)

# ---------- Alimentación ----------
M('462', rac=_, p100=(_, 566, 34, 8.9, 44, 1.9, 0.9, 21, 0.22), tomar='1-2 cucharadas al día, para untar o mezclar con yogur o porridge',
  nota='Los hidratos incluyen 42 g de polialcoholes (maltitol) por 100 g; un consumo excesivo puede tener efecto laxante.')
M('461', rac=55, txt='1 barrita (55 g)', p100=(1572, 376, 15, 7.1, 34, 3.6, _, 37, 0.42), prac=(864, 207, 8.4, 3.9, 19, 2, _, 20, 0.23))
M('460', rac=50, txt='1 barrita (50 g)', p100=(1559, 375, 18, 15, 28, 1.8, _, 27, 0.77), prac=(780, 188, 9.2, 7.6, 14, 0.9, _, 13.3, 0.39))
M('423', p100=(_, 19.2, _, _, 4.3, 1.7, 1, 0, 2.3), nota='La ficha no indica si es por 100 g o por 100 ml.')
M('422', p100=(_, 20, 0.3, 0.2, 2.3, 0.1, 2.6, 0.6, 2.46), nota='La ficha no indica si es por 100 g o por 100 ml.')
M('421', p100=(_, 18.5, 0, 0, 4.1, 1.4, 1.2, 0, 2.4), nota='La ficha no indica si es por 100 g o por 100 ml.')
M('419', p100=(_, 20, 0.2, 0, 2.6, 1, 0.9, 0.5, 2.29), nota='La ficha no indica si es por 100 g o por 100 ml.')
M('418', rac=10, ud='ml', txt='1 servicio (10 ml)', nrac=31, p100=(_, 71, _, _, 8, _, _, 0.1, 0.5), tomar='Aplicar sobre el plato',
  nota='Lleva eritritol, que casi no aporta calorías.')
M('417', p100=(_, 19.3, 0, 0, 4.4, 0.6, 0.7, 0.1, 0.34), nota='La ficha no indica si es por 100 g o por 100 ml.')
M('416', rac=10, txt='10 g', p100=(756, 180, 15, 2.5, 8.8, 3.8, _, 1.5, 1.4), prac=(75.6, 18, 1.5, 0.25, 0.88, 0.38, _, 0.15, 0.14))
M('415', rac=10, txt='10 g', p100=(752, 179, 16.3, 2, 6.6, 2.3, _, 0.9, 1.28), prac=(75.2, 17.9, 1.63, 0.2, 0.66, 0.23, _, 0.09, 0.13))
M('354', rac=20, txt='1 porción (20 g)', nrac=15, prac=(_, 3, 0.1, 0.1, 0.4, _, 0.1, 0.1, 0.3))
M('352', rac=20, txt='1 porción (20 g)', nrac=15, prac=(_, 4, _, _, 0.8, 0.5, 0.5, 0.1, 0.2))
M('324', p100=(83, 20, 0.2, 0, 3.5, 0.8, 0.7, 0.6, 0.2))
M('321', rac=10, txt='10 g', p100=(126, 30, 0.5, 0.1, 5.5, 0.4, 0.6, 0.5, 1.95), prac=(12.6, 3, 0.05, 0.01, 0.55, 0.04, 0.06, 0.05, 0.2))
M('432', rac=30, txt='1 ración (30 g)', nrac=66, sabor='Chocolate blanco',
  p100=(1599, 377.55, 5.75, 3.25, 4.05, 2.73, _, 77.4, 0.83), prac=(479.7, 113.26, 1.75, 0.97, 1.21, 0.81, _, 23.2, 0.25))
M('307', rac=50, txt='1 porción (50 g)', nrac=20, prac=(_, 280, 23.1, 3.1, 9.6, 3.1, 3.6, 12.8, 0), nota='Ingrediente: 100 % cacahuete.')
M('249', rac=10, txt='1 porción (10 g)', nrac=31, p100=(_, 64, 1.5, 0.6, 14.5, 3.1, _, 0.4, _), tomar='Servir al gusto',
  nota='La ficha mezcla «por porción» y «por 100 g»; los valores parecen por 100 g. Lleva maltitol.')
M('247', rac=60, txt='1 barrita (60 g)', p100=(1567, 374, 13.5, 9.5, 45, 3.9, _, 30, 0.45), prac=(940, 225, 8.1, 5.7, 27, 2.4, _, 18, 0.27),
  nota='Lleva maltitol: un consumo excesivo puede tener efecto laxante.')
M('241', rac=60, txt='1 barrita (60 g)', sabor='Original', p100=(1722, 413, 20.7, 9.3, 40.5, 2.4, 3.2, 26, 0.21), prac=(1033, 248, 12.4, 5.6, 24.3, 1.5, 1.9, 15.5, 0.13))
M('146', p100=(1500.6, 359, 16.2, 8.6, 26.1, 1.2, 3.8, 27.2, 0.01), nota='Los hidratos incluyen 15 g de polialcoholes por 100 g.')
M('145', p100=(1500.6, 359, 16.2, 8.6, 26.1, 1.2, 3.8, 27.2, 0.01), nota='Los hidratos incluyen 15 g de polialcoholes por 100 g.')
M('144', txt='Bolsa de 110 g (9 roscos)', p100=(1736.77, 415.1, 13.9, 3.8, 56.3, 3.9, 5.9, 16.2, 0.09))
M('60', rac=50, txt='50 g (1 cacito y medio)', cacito=33, tomar='50 g (1 cacito y medio) en un shaker con 250 ml de agua',
  p100=(1470.94, 351.9, 6.49, 0, 62.64, 0.614, 0, 12.29, 0.02), nota='Cacito de unos 33 g: la marca dice que 50 g son «1 cacito y medio».')
M('18', base='100 ml', p100=(_, 4, 0, 0, 0, 0, _, 0, 1.8))
# ---------- Salud y bienestar ----------
S('413', '4 cápsulas (2 tomas de 2)', nrac=30, activos=[('Colágeno hidrolizado', '1500 mg', _), ('Cartílago hidrolizado en polvo', '300 mg', _), ('· del cual colágeno tipo II', '165 mg', _),
  ('Ácido hialurónico', '130 mg', _), ('Vitamina C', '160 mg', '200 %'), ('Vitamina A', '800 µg', '100 %'), ('L-lisina', '100 mg', _), ('L-prolina', '100 mg', _)])
S('408', '2 cápsulas blandas', activos=[('Aceite de espino amarillo', '1600 mg', _), ('· aporta ácido palmitoleico (omega 7)', '480 mg', _), ('Aceite de comino negro (2,5 % timoquinona)', '200 mg', _),
  ('L-carnosina', '75 mg', _), ('Bisglicinato de zinc', '35 mg', _), ('· aporta zinc', '10 mg', '100 %'), ('Vitamina E', '13,4 mg', '111,7 %'), ('Vitamina A', '2942 µg RE', '367,8 %'), ('Molibdeno', '90 µg', '180 %')])
S('297', '2 cápsulas', tomar='2 cápsulas antes de una comida principal', activos=[('Berberina E.S. 97 %', '320 mg', _), ('Neem 20:1 E.S. 7,5 %', '300 mg', _), ('Orégano E.S. 5:1 (30 % polifenoles)', '300 mg', _),
  ('Tomillo E.S. 5:1', '300 mg', _), ('Clavo E.S. 10:1', '100 mg', _), ('Menta piperita E.S. 10 %', '20 mg', _)])
S('426', '3 perlas', activos=[('Aceite de pescado concentrado (AnchOmega®)', '3000 mg', _), ('· EPA', '1050 mg', _), ('· DHA', '750 mg', _), ('Vitamina E', '12 mg α-TE', '100 %')],
  p100=(3267, 781, 87, 4.3, 0, 0, _, 0, 0), prac=(90, 21, 2.4, 0.12, 0, 0, _, 0, 0))
S('348', '2 perlas', activos=[('Aceite de krill (Rimfrost)', '855 mg', _), ('Luteína 20 % (LuMarin™)', '100 mg', _), ('Astaxantina 10 % (AstaReal®)', '25 mg', _), ('Zeaxantina 10 % (Zeaxanatur®)', '20 mg', _)],
  p100=(3028.63, 733.96, 71.43, 16.49, 7.05, 0, _, 18.55, 0), prac=(42.4, 10.28, 1, 0.24, 0.1, 0, _, 0.26, 0), nota='Contiene crustáceos (krill).')
S('270', '1 cápsula vegetal', activos=[('Bisglicinato de magnesio (Albion™)', '400 mg', _), ('· magnesio', '72 mg', '19,2 %')])
S('333', '2 cápsulas', activos=[('DNF-10®', '500 mg', _), ('· Saccharomyces cerevisiae', '400 mg', _), ('Metabolaid® (verbena de limón e hibisco)', '500 mg', _), ('Azafrán ext. seco 2 % safranal', '60 mg', _)])
S('329', '1 comprimido', tomar='1 comprimido con un vaso de agua media hora antes de acostarse', nota='La ficha no indica los mg de melatonina por comprimido.')
S('306', '3 cápsulas', activos=[('GABA', '500 mg', _), ('Pasiflora ext. seco', '400 mg', _), ('Magnesio', '250 mg', '66,6 %'), ('Uva ext. seco (semillas)', '200 mg', _), ('L-teanina', '200 mg', _), ('Melatonina', '1,9 mg', _)])
S('295', '1 comprimido', tomar='1 comprimido al día con un vaso de agua', nota='La ficha no indica las cantidades de vitamina D3 y K2 por comprimido.')
M('384', rac=10, txt='1 cazo raso (10 g)', cacito=10, nrac=30, sabor='Fresh Lemon', tomar='10 g (1 cazo raso) en 200 ml de agua o leche desnatada',
  p100=(_, 316, 0, 0, 3.5, 0.7, _, 76, 0.3),
  activos=[('Péptidos de colágeno', '5,9 g', _), ('Péptidos de colágeno VERISOL®', '2,5 g', _), ('Vitamina C', '500 mg', '625 %'), ('Ácido hialurónico', '120 mg', _), ('Selenio', '150 µg', '273 %')],
  nota='Los activos son por servicio de 10 g.')
S('266', '1 cápsula', activos=[('SAMe (S-adenosil-L-metionina)', '200 mg', _), ('Vitamina B6', '1 mg', '71,43 %'), ('Folato (vitamina B9)', '100 µg', '50 %'), ('Vitamina B12', '0,20 µg', '8 %')])
S('133', '1 cápsula vegetal', activos=[('L-tirosina (Ajinomoto®)', '700 mg', _)])
S('119', '2 cápsulas vegetales', activos=[('Fosfatidilserina', '400 mg', _), ('L-teanina', '400 mg', _), ('Regaliz ext. seco (2 % glicirricina)', '300 mg', _), ('Rhodiola ext. seco', '200 mg', _)])
S('68', '4 cápsulas (2 tomas de 2)', tomar='2 cápsulas dos veces al día, con o sin comida, durante 4-6 semanas',
  activos=[('Sulfato de glucosamina', '1500 mg', _), ('Sulfato de condroitina', '1000 mg', _), ('MSM', '600 mg', _), ('Curcumina', '300 mg', _)],
  nota='La ficha escribe «sulfato de condroitina MSM 1000 mg 600 mg»: entendemos 1000 mg de condroitina y 600 mg de MSM. Conviene confirmarlo con la etiqueta.')
# ---------- Ganadores ----------
M('411', rac=50, txt='2 cazos (50 g)', cacito=25, tomar='50 g (unos 2 cazos) en 300 ml de agua o leche desnatada, 1-2 veces al día',
  p100=(1600, 380, 3.5, 1.9, 65, 10, _, 25, 0.25), prac=(800, 190, 1.7, 0.9, 32.5, 5, _, 12.5, 0.13), nota='Cazo de unos 25 g: la marca dice que 50 g son «aproximadamente 2 cazos».')
M('315', rac=50, txt='1 ración (50 g)', sabor='Limón', p100=(1540, 368, 0, 0, 92, 40, _, 0, 3.24), prac=(770, 184, 0, 0, 46, 20, _, 0, 1.62))
# ---------- Aminoácidos (parciales: completar con la web de la marca) ----------
M('378', rac=3, txt='3 g (media cuchara medidora)', cacito=6, tomar='3 g (media cuchara medidora) en 300 ml de agua o refresco', activos=[('L-citrulina malato', '3 g', _)],
  nota='100 % L-citrulina malato. Cuchara medidora de unos 6 g: la marca dice que 3 g son media cuchara.')
M('377', rac=2, txt='2 g (media cuchara medidora)', cacito=4, tomar='2 g (media cuchara medidora) en 400 ml de agua o refresco, dos veces al día; en días de entreno, una de ellas 30 min antes',
  nrac=150, activos=[('Beta-alanina', '2 g', _)], nota='Cuchara medidora de unos 4 g: la marca dice que 2 g son media cuchara.')
M('6', rac=5, txt='1 cacito (5 g)', cacito=5, tomar='1 cacito (5 g) en 200 ml de agua o zumo 30-60 min antes de entrenar y otro después (10 g al día)')
M('398', rac=20, txt='1 cazo (20 g)', cacito=20, tomar='20 g (1 cazo) en 250 ml de agua antes o después de entrenar')
M('402', rac=20, txt='2 cazos (20 g)', cacito=10, tomar='20 g (2 cazos de 20 cc aprox.) en 200-250 ml de líquido al día', nota='Cazo de 20 cc, unos 10 g según la marca.')
# ---------- Creatinas ----------
M('264', rac=4, txt='1 dosis (4 g)', sabor='Limón', p100=(1584, 373, 0, 0, 5.7, 0.4, _, 0, 0), prac=(54, 13, 0, 0, 0.2, 0, _, 0, 0), activos=[('Creatina monohidrato (Creapure®)', '3,4 g', _)],
  nota='La ficha da la columna de ración como 3,4 g; la dosis diaria es 4 g de producto con 3,4 g de creatina.')
M('399', rac=3, txt='1 cacito raso (3 g)', cacito=3, activos=[('Creatina monohidrato (Creapure®)', '3 g', _)], tomar='1 cacito raso (5 ml, unos 3 g) al día',
  nota='Incluye cacito dosificador de 5 ml: 1 cacito raso son unos 3 g.')
M('387', rac=3, txt='3 g', nrac=100, activos=[('Creatina monohidrato (Creapure®)', '3 g', _)])
M('438', rac=4, txt='1 scoop (4 g)', cacito=4, tomar='1 dosis directamente en la boca y un sorbo de agua fría', nota='Completar los macros con la etiqueta de BIG.')
# ---------- Proteínas ----------
M('302', rac=30, txt='1 dosis (30 g = 4 cucharadas soperas rasas)', tomar='30 g en un shaker con 300 ml de agua, 1 vez al día',
  p100=(1542, 367, 8.2, 5, 16, 6.7, 17, 49, 1.6), prac=(463, 110, 2.5, 1.5, 4.8, 2, 5, 15, 0.49), activos=[('Calcio', '39 mg', _), ('Cromo', '18 µg', _)],
  nota='Sustitutivo de comida. La ficha da más vitaminas y minerales; aquí solo los primeros.')
M('157', rac=30, txt='1 cazo (30 g)', cacito=30, tomar='30 g (1 cazo dosificador) en 300 ml de agua, leche o bebida vegetal, 30-60 min después de entrenar',
  p100=(1501, 359.2, 0.8, 0.41, 2.72, 0.84, 2.15, 84.2, 1.43), prac=(450.5, 107.7, 0.24, 0.12, 0.82, 0.25, 0.65, 25.26, 0.43),
  activos=[('Aislado de proteína de soja 90 %', '24,6 g', _), ('L-treonina', '900 mg', _), ('L-leucina', '600 mg', _), ('L-lisina', '600 mg', _)])
M('456', rac=30, txt='1 cazo raso (30 g)', cacito=30, tomar='30 g (1 cazo raso) en 200 ml de agua, 1 vez al día, mejor después de entrenar', nota='Macros: ver la etiqueta (p455, mismo producto).')
M('444', rac=30, txt='1 cazo (30 g)', cacito=30, tomar='30 g (1 cazo) en 100-300 ml de leche semidesnatada, 1-3 veces al día')
M('13', rac=_, txt='1 cazo o 1 cazo y medio', tomar='1 o 1,5 cazos en 200-300 ml de agua o leche desnatada, 2 veces al día (después de entrenar y en ayunas)')
# ---------- Vitaminas, pre-entrenos y resistencia ----------
M('405', rac=12, txt='2 scoops (12 g)', cacito=6, nrac=30, activos=[('Super Greens Complex (clorela, espirulina, hierba de trigo y de cebada)', '6000 mg', _)],
  nota='La ficha solo da los activos por dosis, no los macros. Scoop de unos 6 g (12 g = 2 scoops).')
M('425', rac=30, txt='1 dosis (30 g)', nrac=15, p100=(1437, 341, 0, 0, 75, 28, 0.42, 0.15, 1.38), prac=(431, 102, 0, 0, 23, 8.4, 0.12, 0.04, 0.41),
  activos=[('Complejo de nitratos (remolacha y Oxystorm®)', '500 mg', _), ('Malato de L-citrulina', '1000 mg', _), ('Extracto de ginkgo biloba', '50 mg', _), ('BioPerine® (95 % piperina)', '2,5 mg', _),
           ('Sodio', '160 mg', _), ('Potasio', '500 mg', '25 %'), ('Magnesio', '120 mg', '32 %'), ('Vitamina C', '100 mg', '125 %')])
S('424', '1 vial (60 ml)', activos=[('Complejo de nitratos (remolacha y Oxystorm®)', '500 mg', _)], nota='La ficha solo detalla el complejo de nitratos.')
S('403', '1 vial (60 ml)', activos=[('Beta-alanina', '3000 mg', _), ('AAKG', '2000 mg', _), ('Citrulina', '2000 mg', _), ('L-taurina', '2000 mg', _), ('Cafeína', '200 mg', _), ('Vitaminas B3 y B6', '—', _)],
  nota='Composición tal como la da la ficha; se entiende por vial.')
M('358', rac=20, txt='1 cazo raso (20 g)', cacito=20, nrac=20, tomar='20 g (1 cazo raso) en agua, una hora antes de entrenar',
  activos=[('L-citrulina DL-malato', '8 g', _), ('Beta-alanina', '3 g', _), ('Taurina', '1,5 g', _), ('Cafeína anhidra', '200 mg', _), ('BioPerine®', '20 mg', _), ('Potasio', '300 mg', _), ('Sodio', '100 mg', _), ('Calcio', '238 mg', _)],
  nota='Lleva 200 mg de cafeína por dosis. La ficha no da los macros.')
M('235', rac=19, txt='1 cazo (19 g)', cacito=19, p100=(1458, 342, 0.5, 0.1, 9, 2.6, _, 74, 0.53), prac=(277, 65, 0.1, 0.01, 1.7, 0.5, _, 14, 0.1),
  activos=[('L-citrulina', '8 g', _), ('Beta-alanina', '2,5 g', _), ('AAKG', '2 g', _), ('GlycerSize™', '1,5 g', _), ('Nitrato de L-arginina', '1 g', _), ('D-glucuronolactona', '300 mg', _), ('Cafeína anhidra', '295,5 mg', _), ('S7™', '100 mg', _)],
  nota='Unos 300 mg de cafeína por cazo: solo para usuarios avanzados. Los valores con «<» se muestran como el límite. La «proteína» de la tabla son sobre todo aminoácidos (citrulina, beta-alanina).')
M('141', rac=6, txt='1 porción (6 g)', tomar='1 porción (6 g) al día en 150-200 ml de agua, 30 min antes de entrenar',
  activos=[('Beta-alanina (Carnosyn®)', '2 g', _), ('L-arginina AKG', '1 g', _), ('Citrulina malato', '0,75 g', _), ('Taurina', '0,5 g', _), ('Cafeína', '0,2 g', _)],
  nota='La ficha da la composición por 100 g (beta-alanina 33,3 g, arginina AKG 16,6 g, citrulina 12,5 g, taurina 8,3 g, cafeína 3,3 g); aquí está calculada para 6 g. No da macros.')
M('410', rac=50, txt='2 cacitos (50 g)', cacito=25, nrac=20, p100=(1627, 384, 5, 3, 34.8, 5, _, 50, 0.5), prac=(813, 192, 2.5, 1.5, 17.4, 2.5, _, 25, 0.25),
  activos=[('Vitamina C', '45 mg', '56 %'), ('Calcio', '75 mg', '9,4 %'), ('Magnesio', '40 mg', '10,6 %'), ('Fósforo', '180 mg', '25,7 %')],
  nota='La ficha da saturadas y sal como «menos de»; se muestra el límite.')
M('409', rac=50, txt='2 cacitos (50 g)', cacito=25, nrac=10, p100=(1627, 384, 5, 3, 34.8, 5, _, 50, 0.5), prac=(813, 192, 2.5, 1.5, 17.4, 2.5, _, 25, 0.25),
  activos=[('Vitamina C', '45 mg', '56 %'), ('Calcio', '75 mg', '9,4 %'), ('Magnesio', '40 mg', '10,6 %'), ('Fósforo', '180 mg', '25,7 %')],
  nota='La ficha da saturadas y sal como «menos de»; se muestra el límite.')
M('311', rac=50, txt='1 porción (50 g, unas 3 cucharadas)', nrac=10, prac=(782, 184, 1.3, 0.2, 22, 5.1, 0.3, 20, 1), tomar='50 g en los 30 minutos después del ejercicio',
  activos=[('Vitamina C', '24 mg', '30 %'), ('Vitamina B6', '0,8 mg', '57 %'), ('Niacina', '7,3 mg', '46 %')], nota='Aislado de soja con leucina, apto para intolerantes a la lactosa.')
S('300', '1 cápsula', tomar='1 cápsula con 200 ml de agua cada 30-60 min durante el ejercicio; máximo 4 al día', nrac=120,
  activos=[('Sodio', '230 mg', _), ('Potasio', '100 mg', '5 %'), ('Calcio', '26,5 mg', '3,3 %'), ('Magnesio', '18,9 mg', '5 %'), ('Vitamina D3', '5 µg', '100 %'), ('Vitamina B5', '6 mg', '100 %')])
# ---------- Leído de las fotos de etiqueta ----------
ET = 'etiqueta'
M('293', p100=(1665, 394, 6.5, 1.7, 65.6, 5.8, 3.5, 16.5, 1), fuente=ET)
S('407', '6 cápsulas al día', fuente=ET, tomar='Alejado de las comidas, con agua', activos=[('Carbón vegetal activado', '1500 mg', _), ('Chlorella (pared rota)', '750 mg', _), ('Extracto de cilantro', '750 mg', _), ('Caolín (arcilla blanca)', '390 mg', _), ('Anís verde', '390 mg', _)],
  nota='Separar 2 h de cualquier medicación oral. No usar más de 15 días seguidos sin consejo profesional.')
S('406', '2 cápsulas al día (1 antes de cada comida principal)', fuente=ET, activos=[('Betaína HCl', '332 mg', _), ('DigeZyme®', '400 mg', _), ('Papaína', '180 mg', _), ('Bromelaína', '180 mg', _), ('Tolerase® L (lactasa)', '20 mg', _),
  ('Extracto de fumaria', '100 mg', _), ('Extracto de hinojo', '100 mg', _), ('Extracto de manzanilla', '100 mg', _)], nota='No usar en caso de úlcera péptica.')
S('298', '1 cápsula al día', fuente=ET, tomar='45 minutos antes de las comidas o 2 horas después', activos=[('Mezcla de 20 cepas probióticas', '100 mg (15 × 10⁹ UFC)', _), ('F-biotic™ (almidón resistente tipo 2)', '390 mg', _)])
S('296', '2 cápsulas al día', fuente=ET, tomar='2 cápsulas al día; se pueden dividir en dos tomas', activos=[('Saccharomyces boulardii CNCM I-3799', '400 mg (10 × 10⁹ UFC)', _)])
S('85', '1 comprimido', fuente=ET, activos=[('Ácido alfa-lipoico (Alipure®)', '125 mg', _)], p100=(785, 190, 0, 0, 0, 0, _, 0, _),
  nota='La foto de la etiqueta dice «ácido alfa-lipoico racémico» y «por 1 comprimido»; el producto se llama R-ALA 50 cápsulas. Confirmar con el envase.')
S('84', '2 cápsulas vegetales', fuente=ET, activos=[('Cardo mariano ext. seco (80 % silimarina)', '300 mg', _), ('Diente de león ext. seco', '300 mg', _), ('Rábano negro ext. seco 5:1', '250 mg', _), ('Desmodium ext. seco 10:1', '70 mg', _), ('Calcio', '22,86 mg', _)],
  p100=(60, 15, 1.59, 1.58, 0, 0, _, 0, _))
S('79', '3 perlas', fuente=ET, activos=[('Aceite de pescado (omega 3)', '3000 mg', _), ('· ácidos grasos omega 3', '900 mg', _), ('· EPA', '540 mg', _), ('· DHA', '360 mg', _)], p100=(3031.28, 734.58, 71.43, _, 7.1, _, _, 18.67, _))
S('78', '1 cápsula vegetal', fuente=ET, activos=[('Vitamina A', '800 µg RE', _), ('Vitamina C', '80 mg', _), ('Vitamina D3', '5 µg', _), ('Vitamina E', '12 mg α-TE', _), ('Vitamina B1', '1,1 mg', _), ('Vitamina B2', '1,4 mg', _),
  ('Vitamina B3', '16 mg NE', _), ('Vitamina B5', '6 mg', _), ('Vitamina B6', '1,4 mg', _), ('Vitamina B9', '200 µg', _), ('Vitamina B12', '2,5 µg', _), ('Biotina', '50 µg', _),
  ('Magnesio (citrato)', '200 mg', _), ('Calcio (bisglicinato)', '200 mg', _), ('Hierro (Ferrochel®)', '14 mg', _), ('Zinc (bisglicinato)', '10 mg', _), ('Manganeso', '2 mg', _), ('Cobre', '1 mg', _), ('L-selenometionina', '50 µg', _), ('Cromo (Chromax®)', '40 µg', _)])
M('4', rac=10, txt='1 servicio (10 g)', fuente=ET, p100=(1656.28, 0, 0, _, 0.06, _, _, 99, _), activos=[('GFS Aminos (10 aminoácidos esenciales y arginina)', '10 g', _), ('Vitamina B6', '1,4 mg', '100 %')],
  nota='La etiqueta dice «0 kcal (acalórico)» pero también 1656,28 kJ por 100 g y 99 g de proteína: los datos de energía de la etiqueta se contradicen.')
S('379', '4 cápsulas al día', fuente=ET, tomar='4 cápsulas al día con un vaso de agua', nrac=45, activos=[('Creatina monohidrato (Creapure®)', '100 % del contenido', _)],
  nota='La etiqueta no da los gramos de creatina por cápsula. El beneficio de la creatina se obtiene con 3 g al día.')
S('45', '2 cápsulas', fuente=ET, activos=[('Creatina monohidrato alcalina (Kre-Alkalyn®)', '1500 mg', _)], p100=(1273.04, 304.89, 0.54, 0.54, 0, 0, _, 10.88, _))
M('455', rac=30, txt='1 cazo raso (30 g)', cacito=30, fuente=ET, tomar='30 g (1 cazo raso) en 200 ml de agua, 1 vez al día, mejor después de entrenar',
  p100=(1626, 389, 0.5, 0.1, 1.7, 0.5, _, 94.4, 0.5), prac=(489, 117, 0.15, 0.03, 0.51, 0.15, _, 28.32, 0.15), activos=[('Vitamina B6', '0,49 mg', '35 %')])
S('82', '1 cápsula vegetal', fuente=ET, activos=[('Vitamina B3', '74,4 mg', _), ('Inositol', '50 mg', _), ('Vitamina B5', '49,7 mg', _), ('Vitamina B2', '49,5 mg', _), ('Vitamina B1', '47,3 mg', _), ('Vitamina B6', '4,99 mg', _),
  ('Vitamina B9', '0,95 mg', _), ('Vitamina B12', '0,5 µg', _), ('Vitamina B7 (biotina)', '0,1 mg', _)], p100=(423.67, 100.44, 8.88, 2.83, 10.6, 0.37, _, 0.07, _))
S('81', '1 comprimido', fuente=ET, activos=[('Picolinato de cromo (Chromax®)', '16 mg', _), ('· cromo', '200 µg', _)], p100=(115, 25, 0, 0, 6.84, 0, _, 0, _))
S('404', '1 vial (60 ml) al día', fuente=ET, tomar='1 vial en 800 ml de líquido media hora antes de entrenar', activos=[('Cafeína', '200 mg', _)],
  nota='Ingredientes (sabor lima-limón): beta-alanina, AAKG, L-citrulina, L-taurina, cafeína y vitaminas B3 y B6; la etiqueta no da las cantidades salvo la cafeína. No recomendado a menores ni embarazadas.')
M('397', rac=50, txt='1 ración (50 g)', fuente=ET, p100=(1613, 386, 2.4, 0.2, 5.7, 4.8, _, 85.5, 0.1), prac=(806.5, 193, 1.2, 0.1, 2.85, 2.4, _, 42.75, 0.05),
  activos=[('DigeZyme® (complejo de enzimas)', '50 mg', _), ('Vitamina B6', '1,40 mg', '100 %')], nota='La etiqueta da la ración en 50 g.')
# ---------- Web de Vitobest ----------
VB = 'web de la marca'; V = 'https://www.vitobest.com/es/'
S('457', '5 cápsulas vegetales al día', fuente=VB, url=V+'nutricion-deportiva-vitobest/potenciadores-vitobest/506-daa-d-aspartic-acid.html',
  tomar='3 por la mañana en ayunas y 2 antes de dormir; 14 días seguidos, 10 de descanso y otros 14', activos=[('Ácido D-aspártico', '3000 mg', _), ('Bisglicinato de zinc', '50 mg', _), ('· zinc', '10 mg', '100 %')])
S('269', '4 cápsulas vegetales al día', fuente=VB, url=V+'nutricion-deportiva-vitobest/aminoacidos-vitobest/763-alc-acetil-l-carnitina.html',
  tomar='2 media hora antes de una comida y 2 antes de hacer ejercicio', activos=[('Acetil L-carnitina', '3000 mg', _)], nota='Datos de la ALC de Vitobest; confirmar que es la misma marca.')
S('265', '2 cápsulas vegetales al día', fuente=VB, url=V+'salud-y-bienestar/salud-femenina/179-candida-support.html',
  activos=[('Caprilato de sodio', '500 mg', _), ('Pau de arco ext. seco 4:1', '200 mg', _), ('Orégano ext. seco 5:1', '200 mg', _), ('Semillas de pomelo ext. seco 10:1', '100 mg', _), ('Ajo ext. seco (1 % alicina)', '100 mg', _),
           ('Clavo ext. seco', '50 mg', _), ('Lactoferrina', '50 mg', _), ('Lactobacillus acidophilus La-14® (9 × 10⁹ UFC)', '30 mg', _)])
S('135', '3 cápsulas vegetales al día', fuente=VB, url=V+'salud-y-bienestar/formulas-vitobest/668-v-col.html',
  activos=[('Bergavit™ (bergamota, 40 % flavonoides)', '375 mg', _), ('Berberis aristata (97 % berberina)', '300 mg', _), ('Espino blanco ext. seco 10:1', '300 mg', _), ('Capros® (amla)', '300 mg', _),
           ('Bisglicinato de magnesio (Albion™)', '200 mg', _), ('· magnesio', '36,6 mg', _), ('Policosanoles de caña', '100 mg', _), ('Mediteanox® (olivo, 15 % hidroxitirosol)', '45 mg', _), ('Vitamina D', '100 µg', '2000 %')])
S('130', '1 cápsula vegetal al día', fuente=VB, url=V+'salud-y-bienestar/especiales-vitobest/168-digestyme.html', tomar='1 cápsula al día en la comida principal',
  activos=[('Aloe ext. seco 200:1', '100 mg', _), ('Regaliz ext. seco (2 % glicirricina)', '100 mg', _), ('Carbonato de magnesio', '150 mg', _), ('· magnesio', '28,6 mg', _), ('Bicarbonato sódico', '100 mg', _),
           ('DigeZyme™ (enzimas digestivas)', '50 mg', _), ('FloraMix® (probióticos)', '40 mg', _), ('Pylopass™ (L. reuteri)', '10 mg', _)])
S('118', '1 cápsula vegetal al día', fuente=VB, url=V+'nutricion-deportiva-vitobest/aminoacidos-vitobest/161-nac.html', tomar='1 cápsula al día, 30 min antes de una comida', activos=[('N-acetil L-cisteína (NAC)', '300 mg', _)])
S('272', '2 cápsulas vegetales al día', fuente=VB, url=V+'salud-y-bienestar/formulas-vitobest/771-glucobest.html', tomar='2 cápsulas al día antes de las comidas',
  activos=[('Gymnema sylvestre ext. seco (25 % ácidos gymnémicos)', '500 mg', _), ('Berberis aristata (98 % berberina)', '500 mg', _), ('Ácido R-alfa lipoico (Alipure®)', '100 mg', _), ('Canela ext. seco 5:1', '100 mg', _),
           ('Picolinato de cromo (Chromax®)', '16 mg', _), ('· cromo', '200 µg', '500 %')], nota='Si tomas medicación para la glucosa, consúltalo antes con tu médico.')
S('83', '1 cápsula vegetal al día', fuente=VB, url=V+'salud-y-bienestar/vitaminas-vitobest/226-vitamin-c-1000.html', tomar='1 cápsula al día, mejor con las comidas',
  activos=[('Vitamina C', '900 mg', '1125 %'), ('Bioflavonoides de cítricos (50 % hesperidina)', '100 mg', _)])
S('441', '1 cápsula vegetal al día', fuente=VB, url=V+'salud-y-bienestar/minerales-vitobest/200-magnesium-bisglycinate-chelapure.html',
  activos=[('Bisglicinato de magnesio (ChelaPure®)', '500 mg', _), ('· magnesio', '100 mg', '26,7 %')])
S('355', '1 cápsula vegetal al día', fuente=VB, url=V+'salud-y-bienestar/vitaminas-vitobest/627-Vitamina-d-vitobest.html', activos=[('Vitamina D', '100 µg (4000 UI)', '2000 %')],
  nota='Datos de la Vitamina D de Vitobest; confirmar que es la misma marca.')
S('446', '1 cápsula vegetal al día', fuente=VB, url=V+'salud-y-bienestar/especiales-vitobest/1059-caffeine-200.html', activos=[('Cafeína anhidra', '200 mg', _)],
  nota='Datos de Caffeine 200 de Vitobest. No apto para menores ni embarazadas.')
S('262', '2 cápsulas vegetales al día', fuente=VB, url=V+'salud-y-bienestar/control-de-peso-vitobest/144-w-retic.html', tomar='2 al día, 20 minutos antes del desayuno y de la comida',
  activos=[('Cebolla ext. seco', '200 mg', _), ('Ortosifón ext. seco', '160 mg', _), ('Vara de oro ext. seco', '160 mg', _), ('Abedul ext. seco', '150 mg', _), ('Diente de león ext. seco', '100 mg', _),
           ('Enebro ext. seco', '100 mg', _), ('Gluconato de potasio', '50 mg', _), ('Fosfato bicálcico', '40 mg', _), ('Vellosilla ext. seco', '20 mg', _)])
S('230', '2 cápsulas vegetales al día', fuente=VB, url=V+'salud-y-bienestar/plantas-vitobest/545-ashwagandha-ashwanature-root.html',
  activos=[('Ashwagandha ext. seco de raíz (AshwaNature Root®, 5 % withanólidos)', '600 mg', _)], nota='Datos de la Ashwagandha de Vitobest; confirmar que es la misma marca.')
S('268', '1 vial (10 ml)', fuente=VB, url=V+'nutricion-deportiva-vitobest/aminoacidos-vitobest/485-l-carnitine-3000-viales.html', activos=[('L-carnitina tartrato (Carnipure™)', '3000 mg', _)],
  p100=(432.51, 103.37, 0, 0, 0.0021, 0.0012, _, 30, 0.00454), prac=(43.25, 10.34, 0, 0, 0.00021, 0.00012, _, 3, 0.00045))
M('61', rac=30, txt='1 dosificador (30 g)', cacito=30, fuente=VB, url=V+'nutricion-deportiva-vitobest/proteinas-vitobest/295-whey-matrix-5050.html', tomar='30 g en 250 ml de agua, 1-2 veces al día, una después de entrenar',
  p100=(1512, 361, 1.3, 0.8, 38, 11, _, 50, 1.9), prac=(454, 108, 0.4, 0.3, 11, 3.2, _, 15, 0.6), activos=[('L-glutamina (Ajinomoto®)', '3 g', _), ('Creatina (Clonapure®)', '0,75 g', _)],
  nota='Valores del primer sabor de la web de Vitobest; según el sabor, la proteína va de 45 a 50 g por 100 g.')
M('44', rac=50, txt='1 ración (50 g)', fuente=VB, url=V+'nutricion-deportiva-vitobest/carbohidratos-vitobest/474-amylopectin.html', sabor='Neutro',
  p100=(1500, 353, 0, 0, 88, 0, _, 0.3, 0.2), prac=(750, 176, 0, 0, 44, 0, _, 0.2, 0.1), nota='Datos de la Amylopectin de Vitobest; confirmar la marca. Con sabor cambian un poco (manzana: 347 kcal/100 g).')
M('80', rac=50, txt='1 cacito colmado (50 g)', cacito=50, tomar='50 g (1 cacito colmado) o 100 g (2) al día, antes y después de entrenar o solo después',
  nota='La página de la marca ya no existe y la ficha de AJ7 no trae la tabla: falta copiar los macros de la etiqueta.')
M('310', rac=50, txt='1 dosificador (50 g)', cacito=50, fuente=VB, url=V+'nutricion-deportiva-vitobest/endurance-vitobest/507-recovery-total.html', tomar='50 g en 250 ml de agua después del ejercicio',
  p100=(1526, 364, 1.2, 0, 60, 55, _, 29, 1), prac=(763, 182, 0.6, 0, 30, 28, _, 14, 0.5),
  activos=[('Proteína de suero hidrolizada (Lacprodan® HYDRO.power)', '10 g', _), ('L-glutamina', '3 g', _), ('BCAA 2:1:1', '3 g', _), ('MSM', '0,5 g', _), ('Sulfato de glucosamina', '0,5 g', _), ('Zinc', '10 mg', '100 %')],
  nota='Valores del primer sabor de la web; varían poco según el sabor.')
M('257', rac=50, txt='1 dosificador (50 g)', cacito=50, fuente=VB, url=V+'nutricion-deportiva-vitobest/endurance-vitobest/335-sport-drink.html', tomar='50 g en 500 ml de agua durante el entrenamiento',
  p100=(1532, 366, 0, 0, 88, 5.3, _, 3.1, 0), prac=(766, 183, 0, 0, 44, 2.6, _, 1.5, 0),
  activos=[('Mezcla de carbohidratos', '44,8 g', _), ('ATP Extreme (ribosa, beta-alanina, citrulina, arginina)', '3,25 g', _), ('Vitamina C', '80 mg', '100 %'), ('Calcio', '132 mg', '16,5 %'), ('Hierro', '4 mg', '28,6 %')],
  nota='Valores del primer sabor de la web; varían poco según el sabor.')
M('116', fuente=VB, url=V+'alimentacion/cereales-vitobest/594-harina-de-arroz.html', sabor='Neutro', p100=(1550, 365, 1, 0.4, 81, 0, _, 8, 0), tomar='Para desayunos y postres',
  nota='Con sabor cambian un poco (brownie: 355 kcal y 8,3 g de proteína por 100 g).')
# ---------- Otras webs ----------
M('376', rac=2, txt='1 servicio (2 g)', nrac=150, fuente='web de la marca', url='https://shop.biotechusa.com/products/l-arginine-300-g',
  tomar='1 servicio en 400 ml de agua, 2 al día (días de entreno: uno 30 min antes y otro antes de dormir)', activos=[('L-arginina clorhidrato', '1,8 g', _), ('· L-arginina', '1,5 g', _)],
  nota='Sin azúcar ni grasa según la marca; no publica la tabla de energía.')
M('194', rac=3, txt='1 medida de 5 ml (3 g)', cacito=3, fuente='tienda', url='https://www.decathlon.be/fr/p/mp/betalanina-professional-300g-de-io-genix/cf45b425-a6fb-409f-a5f9-d5f0af52d679/g410',
  tomar='3 g (1 medida de 5 ml) en agua u otra bebida, 1 vez al día', activos=[('Beta-alanina', '3000 mg', _)], nota='Puede dar hormigueo (parestesia), es normal y pasa solo.')
M('185', rac=60, ud='ml', txt='1 gel (60 ml)', fuente='web de la marca', url='https://www.scienceinsport.com/eu/go-isotonic-energy-gels-sis', tomar='No necesita agua',
  activos=[('Hidratos de carbono', '22 g', _)], nota='La marca solo publica los hidratos por gel; falta el resto de la tabla.')
for _i in ['459', '328', '188', '294', '98', '177', '96', '5', '391', '388', '221', '396', '390', '246', '212', '207', '174', '12', '375', '340', '245', '182', '143', '106', '95', '186']:
    X(_i, 'Ni la web de AJ7 ni la de la marca publican la tabla: hay que copiarla de la etiqueta del envase.')
# 456 es el mismo HydroBeef que 455 (otro tamaño): mismos valores de la etiqueta
M('456', rac=30, txt='1 cazo raso (30 g)', cacito=30, fuente=ET, tomar='30 g (1 cazo raso) en 200 ml de agua, 1 vez al día, mejor después de entrenar',
  p100=(1626, 389, 0.5, 0.1, 1.7, 0.5, _, 94.4, 0.5), prac=(489, 117, 0.15, 0.03, 0.51, 0.15, _, 28.32, 0.15), activos=[('Vitamina B6', '0,49 mg', '35 %')],
  nota='Etiqueta del mismo producto en formato de 1,8 kg.')
# ---------- Segunda búsqueda (5-12-2026): web oficial de American Nutrition y tiendas que copian la etiqueta ----------
ANW = 'https://americannutrition.es/productos/'
M('174', rac=30, txt='1 ración (30 g)', nrac=66, fuente='web de la marca', url=ANW+'iso-protein-2', sabor='Chocolate blanco', tomar='30 g en 250 ml de agua o leche desnatada, 1-2 veces al día (desayuno y después de entrenar)',
  p100=(1525, 364, 1.4, 0.2, 0.4, 0.2, _, 89, 0.14), prac=(457, 109.2, 0.42, 0, 0.1, 0, _, 26.7, 0.04), nota='Los hidratos por ración la marca los da como «menos de 0,1 g».')
M('390', rac=30, txt='1 ración (30 g)', fuente='web de la marca', url=ANW+'proteina-whey-pro',
  p100=(1584, 374, 4.5, 2.6, 3.7, 2, _, 78, 0.83), prac=(475, 112, 1.35, 0.78, 1.11, 0.69, _, 23.4, 0.25),
  nota='Datos de la Whey Pro de American Nutrition, la whey concentrada de la marca; confirmar con el envase que es el mismo producto.')
M('177', rac=10, txt='1 dosis (10 g)', nrac=30, fuente='web de la marca', url=ANW+'maps-essentials', tomar='10 g al día en 200-250 ml de agua, antes o después de entrenar',
  activos=[('L-leucina', '2,2 g', _), ('L-isoleucina', '1,3 g', _), ('L-valina', '1,3 g', _), ('L-lisina', '1 g', _), ('L-fenilalanina', '1 g', _), ('L-treonina', '0,9 g', _), ('L-metionina', '0,6 g', _), ('L-triptófano', '0,5 g', _)],
  nota='La marca solo da los aminoácidos, no la tabla de energía.')
TI = 'tienda'
M('396', rac=30, txt='1 ración (30 g)', fuente=TI, url='https://mabegonutricionydeporte.com/whey-concentrado/415-511-premium-whey-100-2-kg-gn-.html',
  p100=(1559, 373, 4.1, 2.5, 9, 4.3, _, 75, 0.85), nota='Tabla copiada igual en dos tiendas (Mabego y Mundobiosport). La columna por ración está calculada.')
M('246', rac=30, txt='1 cacito (30 g)', cacito=30, sabor='Minidona blanco', fuente=TI, url='https://cerrefit.es/case%C3%ADna/7470-micellar-casein-1kg-minidona-blanco-big-659675525921.html',
  tomar='30 g en 300-350 ml de agua o leche desnatada, mejor antes de dormir',
  p100=(1572.66, 376.23, 4.8, 3.04, 6.9, 6.44, 0, 76.35, 0.44), prac=(471.84, 112.88, 1.44, 0.91, 2.07, 1.93, 0, 22.91, 0.13))
M('207', rac=30, txt='1 cacito (30 g)', cacito=30, sabor='Natillas', fuente=TI, url='https://www.nutrideon.es/inicio/5461-big-micellar-casein-1kg-0803562905456.html',
  tomar='1 cacito (30 g) en 300-350 ml de agua o leche desnatada, antes de dormir',
  p100=(1524, 364.6, 3.1, 1.9, 8, 5.6, 1.4, 75.5, 0.25), prac=(457.5, 109.4, 0.9, 0.6, 2.4, 1.7, 0.4, 22.6, 0.07), nota='Valores del sabor natillas; varían algo según el sabor.')
M('95', rac=18.9, txt='1 ración (18,9 g)', fuente=TI, url='https://www.fitadium.com/es/4251-moonstruck-ii-pre-entrenamiento-510g.html',
  prac=(255, 60, _, _, _, _, _, 13, 0.1), activos=[('Complejo bomba (arginina, AAKG, beta-alanina, citrulina)', '13 g', _), ('Complejo Nox (remolacha y vid)', '2 g', _), ('Energía y concentración (cafeína, ginkgo, ginseng, té verde)', '450 mg', _)],
  nota='Lleva cafeína: solo adultos. La tienda no deja claro a qué fila corresponden los 2 g de la tabla, así que no se muestran grasas ni hidratos.')

# ---------- Tercera búsqueda (5-12-2026): fotos de la etiqueta real en Open Food Facts y webs de las marcas ----------
# Cada número está copiado de la foto de la etiqueta (enlace en url). Los «<x» se copian tal cual.
OFF = 'https://world.openfoodfacts.org/product/'
M('13', rac=35, txt='1 cacito colmado (35 g)', cacito=35, nrac=57, fuente=ET, url=OFF + '8594159531161',
  tomar='1 o 1,5 cazos en 200-300 ml de agua o leche desnatada, 2 veces al día (después de entrenar y en ayunas)',
  p100=(1627, 383, 1.8, '<0,8', 1.8, '<1', _, 90, '<1'), prac=(569, 134, 0.6, '<0,3', 0.6, '<0,4', _, 31.5, '<0,4'),
  activos=[('DigeZyme® (complejo de enzimas)', '52,5 mg', _)], nota='Etiqueta de Amix IsoPrime CFM (envase de 2 kg). Proteína en base seca.')
S('6', '2 cacitos (12 g)', fuente=ET, url=OFF + '8594060004181', nrac=44,
  tomar='12 g (2 cacitos) en 200 ml de agua o zumo, antes y/o después de entrenar',
  activos=[('BCAA instantáneos', '5000 mg', _), ('· L-leucina', '2500 mg', _), ('· L-isoleucina', '1250 mg', _), ('· L-valina', '1250 mg', _), ('L-glutamina micronizada', '5000 mg', _)],
  nota='La etiqueta de Amix solo declara los aminoácidos por dosis, no la tabla de energía (el aporte es mínimo). Datos del envase de 530 g; la dosis es la misma.')
M('80', rac=50, txt='1 cacito colmado (50 g)', cacito=50, fuente=ET, url=OFF + '8436540531490',
  tomar='50 g (1 cacito colmado) o 100 g (2) al día, antes y después de entrenar o solo después',
  p100=(1540, 368.07, 2.59, 1.47, 68.89, 43.24, _, 20, 0.15), prac=(770, 184.03, 1.30, 0.74, 34.45, 21.62, _, 10, 0.08),
  activos=[('Concentrado de proteína de suero (Lacprodan® 80)', '11,5 g', _), ('Creatina monohidrato (Creapure®)', '0,86 g', _)],
  nota='Etiqueta del mismo Monster Gainer 2200 en formato de 1,5 kg.')
M('221', rac=4, txt='1 dosis (4 g)', fuente=ET, url=OFF + '0659675609607', tomar='1 dosis (4 g) al día',
  p100=(201.82, 48.3, 0, 0, 12, 0.1, 0.2, 0, 0), prac=(8.07, 1.93, 0, 0, 0.48, 0, 0.01, 0, 0),
  activos=[('Creatina monohidrato (Creapure®)', '3 g', _)], nota='Etiqueta de la creatina BIG sabor Kojak.')
S('106', '1 dosis (17 g)', fuente=ET, url=OFF + '5999076253555', nrac=20, tomar='1 dosis (17 g) al día, antes de entrenar',
  activos=[('L-arginina HCl', '1496 mg', _), ('· de la cual L-arginina', '1237 mg', _), ('Beta-alanina', '1400 mg', _), ('L-citrulina', '1000 mg', _),
           ('Cafeína anhidra', '200 mg', _), ('BCAA', '136 mg', _), ('· L-leucina', '68 mg', _), ('· L-isoleucina', '34 mg', _), ('· L-valina', '34 mg', _),
           ('Citrato', '219 mg', _), ('Fumarato', '4,5 mg', _), ('Dextrosa', '8,4 g', _), ('Niacina', '8,0 mg', '50 %'), ('Vitamina B6', '0,21 mg', '15 %'),
           ('Magnesio', '56,2 mg', '15 %'), ('Hierro', '2,1 mg', '15 %'), ('Zinc', '1,5 mg', '15 %'), ('Cromo', '6,0 µg', '15 %')],
  nota='Lleva 200 mg de cafeína por dosis: solo adultos, no más de una al día. BioTech no da tabla de energía en este producto.')
M('185', rac=60, ud='ml', txt='1 gel (60 ml)', base='100 ml', fuente=ET, url=OFF + '5025324004287', tomar='No necesita agua',
  p100=(613, 144, 0.1, 0.0, 36, 1.0, _, 0.0, 0.01), prac=(_, 87, 0.0, 0.0, 22, 0.6, _, 0.0, 0.01),
  nota='Etiqueta de SIS GO Isotonic Energy Gel. Los kJ por gel no se leen bien en la foto.')
S('186', '1 gel (60 ml)', fuente=ET, url=OFF + '0816435023435', tomar='Durante esfuerzos largos, sobre todo en la última parte; no más de 1 al día',
  prac=(_, 160, _, _, 40, 19, _, _, _),
  activos=[('L-taurina', '1000 mg', _), ('Citicolina', '250 mg', _), ('L-teanina', '200 mg', _), ('Cafeína', '200 mg', _), ('Sodio', '15 mg', _)],
  nota='Valores de la etiqueta de SIS Beta Fuel + Nootropics (formato de EE. UU., que da calorías e hidratos por gel). Lleva 200 mg de cafeína: solo adultos.')
M('188', rac=_, txt='Al gusto (100 g de referencia)', fuente=ET, url=OFF + '8435569306485', sabor='Praliné',
  p100=(1568, 376, 6.6, 1.4, 61, 1.3, 9.7, 13, 0.04), nota='Etiqueta de IO Genix Oatmeal sabor praliné; los otros sabores varían un poco.')
M('376', rac=4, txt='1 dosis (4 g, 2 × 2 g)', nrac=75, fuente=ET, url=OFF + '5999076227716', tomar='4 g al día (2 tomas de 2 g)',
  p100=(1635, 384, 0, 0, 8.0, '<0,5', _, 75, 0), prac=(65, 15, 0, 0, '<0,5', '<0,5', _, 3.0, 0),
  activos=[('Complejo de L-arginina', '4 g', _), ('· del cual L-arginina', '3 g', _)], nota='Etiqueta de BioTech USA L-Arginine en polvo.')
S('387', '3 g', nrac=100, fuente='web de la marca', url=ANW + '100-creatina-monohidrato-creapure', tomar='3 g al día disueltos en agua, antes o después de entrenar',
  activos=[('Creatina monohidrato (Creapure®)', '3 g', _)], nota='100 % creatina, sin aditivos: la marca solo declara la creatina por dosis.')
S('177', '1 dosis (10 g)', nrac=30, fuente='web de la marca', url=ANW + 'maps-essentials', tomar='10 g al día en 200-250 ml de agua, antes o después de entrenar',
  activos=[('L-leucina', '2,2 g', _), ('L-isoleucina', '1,3 g', _), ('L-valina', '1,3 g', _), ('L-lisina', '1 g', _), ('L-fenilalanina', '1 g', _), ('L-treonina', '0,9 g', _), ('L-metionina', '0,6 g', _), ('L-triptófano', '0,5 g', _)],
  nota='La marca solo declara los aminoácidos por dosis.')
S('182', '1 servicio (20 g)', nrac=20, fuente='tienda', url='https://www.decathlon.es/es/p/mp/preentreno-life-pro-elektro-400g-aumenta-rendidimiento-y-reduce-fatiga/643261ef-51c7-49cc-abdf-580225838c85/g287',
  tomar='1 cazo (20 g) en 200-250 ml de agua, 30-40 minutos antes de entrenar',
  activos=[('L-citrulina malato (2:1)', '8 g', _), ('Beta-alanina', '3 g', _), ('Taurina', '1,5 g', _), ('Cafeína anhidra', '200 mg', _), ('BioPerine® (pimienta negra)', '20 mg', _), ('· piperina', '19 mg', _),
           ('Extracto seco de menta', '4 mg', _), ('· mentol', '1,6 mg', _), ('Potasio', '300 mg', '15 %'), ('Sodio', '346,5 mg', _), ('Calcio', '238 mg', '30 %')],
  nota='Tabla publicada por Life Pro (vendedor oficial en Decathlon) y foto de la etiqueta. Lleva 200 mg de cafeína: solo adultos.')
M('444', rac=30, txt='1 cazo (30 g)', cacito=30, fuente=ET, url=OFF + '8425252160883', tomar='30 g (1 cazo) en 100-300 ml de leche semidesnatada, 1-3 veces al día',
  p100=(1559.65, 373.12, 1.39, 0.85, 1.57, 0.21, 1.36, 87.91, 1.24), prac=(467.94, 111.93, 0.42, 0.25, 0.47, 0.06, 0.41, 26.38, 0.37),
  activos=[('Aislado de proteína de suero (Lacprodan® SP-9225)', '28,35 g', _)],
  nota='Etiqueta de CFM ISO ZERO de BIG; la del sabor Cacaolat todavía no está publicada y sus valores pueden variar un poco.')
