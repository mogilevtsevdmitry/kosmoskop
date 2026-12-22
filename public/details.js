const stories={
 Sun:'В ядре водород превращается в гелий. Видимый диск Солнца образует фотосфера, над которой простирается раскалённая корона.',
 Mercury:'За два оборота вокруг Солнца Меркурий трижды поворачивается вокруг оси. В постоянно затенённых полярных кратерах сохранился водяной лёд.',
 Venus:'Плотная атмосфера из углекислого газа удерживает тепло. Венера вращается в обратную сторону, а оборот вокруг оси длится дольше местного года.',
 Earth:'Океаны покрывают около 71% поверхности. Наклон оси меняет угол падения солнечных лучей и продолжительность дня в течение года.',
 Mars:'Оксиды железа придают пыли красный цвет. На Марсе возвышается вулкан Олимп и тянется система каньонов Долины Маринер.',
 Jupiter:'Светлые зоны и тёмные пояса образуют облачные потоки. Большое Красное Пятно — гигантский долгоживущий атмосферный вихрь.',
 Saturn:'Кольца состоят преимущественно из частиц водяного льда. Ближе к планете частицы движутся быстрее, чем у внешнего края колец.',
 Uranus:'Ось вращения наклонена примерно на 98°. У полюсов летний день и зимняя ночь длятся десятилетиями.',
 Neptune:'Метан поглощает часть красного света в атмосфере. В облаках возникают тёмные вихри и дуют одни из самых быстрых ветров в Солнечной системе.',
 Pluto:'Светлая область в форме сердца называется областью Томбо. Её западную часть занимает равнина Спутника, покрытая азотным льдом.',
 Moon:'Луна синхронно вращается вокруг своей оси и Земли, поэтому с Земли видна преимущественно одна сторона. Тёмные моря — равнины застывшей лавы.',
 Titan:'Плотная азотная атмосфера скрывает озёра и моря жидких углеводородов. Метан образует облака и выпадает дождём.',
 Europa:'Под ледяной корой, вероятно, существует океан солёной воды. На поверхности заметны длинные пересекающиеся трещины.',
 Io:'Приливные деформации разогревают недра Ио и поддерживают интенсивный вулканизм.',
 Enceladus:'Из разломов у южного полюса вырываются струи водяного пара и ледяных частиц.',
 Ceres:'Крупнейшее тело главного пояса астероидов. Светлые участки в кратере Оккатор содержат отложения солей.',
 Vesta:'На юге Весты расположен огромный ударный бассейн Реясильвия. Часть выброшенной породы достигла Земли в виде метеоритов.',
 Halley:'Комета Галлея движется вокруг Солнца в направлении, противоположном движению планет. При нагреве льда вокруг ядра возникает газопылевая оболочка.'
}
const fmt=new Intl.NumberFormat('ru',{maximumSignificantDigits:5})
const num=n=>fmt.format(n)
const mass=n=>{const exp=Math.floor(Math.log10(n));return num(n/10**exp)+' × 10'+String(exp).replace(/\d/g,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[c])+' кг'}
const hours=h=>h>=48?num(h/24)+' сут.':num(h)+' ч'
const AU=149597870.7
export function describe(o,key,physical,el){
 const panel=document.querySelector('main'),facts=document.getElementById('facts')
 panel.classList.remove('folded')
 document.getElementById('fold').setAttribute('aria-expanded','true')
 const [diameter,m,density,spin,year,albedo,gravity,escape]=physical[key]||[]
 const [size,reflect,rotation,H]=o.properties||[]
 const rows=[]
 function section(title){rows.push('<h3>'+title+'</h3>')}
 function row(title,value,id=''){rows.push('<div><span>'+title+'</span><strong '+(id?'id="'+id+'"':'')+'>'+value+'</strong></div>')}
 const sun=o.index===0,sat=!!o.parent
 const media=o.media
 if(media?.map){
  const source=media.map.startsWith('observations/')?'observations/sources.html#'+media.map.split('/')[1]:media.mapSource
  const label=key==='Titan'?'Титан · облака в видимом свете':'Карта по наблюдениям'
  rows.push('<a class="provenance" href="'+source+'" target="_blank" rel="noopener">'+label+' ↗</a>')
 }else if(media?.photo)rows.push('<p>Доступен отдельный снимок. Полной карты для 3D в каталоге нет.</p>')
 if(media?.photo){
  rows.push('<figure><a href="'+media.photo+'" target="_blank" rel="noopener"><img loading="lazy" decoding="async" src="'+media.photo+'" alt="Снимок объекта"></a><figcaption>Снимок объекта<br><a href="'+media.photoSource+'" target="_blank" rel="noopener">Источник и обработка ↗</a></figcaption></figure>')
 }
 if(stories[key])rows.push('<p>'+stories[key]+'</p>')
 if(sun){
  section('Строение звезды')
  row('Спектральный класс','G2 V')
  row('Возраст','≈ 4,6 млрд лет')
  row('Диаметр','≈ 1,39 млн км')
  row('Масса',mass(1.9885e30))
  row('Температура фотосферы','≈ 5 500 °C')
  row('Температура ядра','≈ 15 млн °C')
  row('Вращение на экваторе','≈ 25 сут.')
  row('Вращение у полюсов','≈ 36 сут.')
  row('Свет до Земли','≈ 8 мин 20 с')
 }else{
  section('На выбранную дату · модель')
  row(sat?'До центра планеты':'До Солнца','—','separation')
  row(sat?'Скорость относительно планеты':'Орбитальная скорость','—','velocity')
  section('Физические свойства')
  row('Средний диаметр',diameter||size?num(diameter||size)+' км':'Нет в таблице')
  if(m)row('Масса',mass(m))
  if(density)row('Плотность',num(density)+' г/см³')
  if(gravity)row(sat?'Тяготение у поверхности':'Тяготение на экваторе',num(gravity)+' м/с²')
  if(escape)row('Вторая космическая',num(escape)+' км/с')
  if(spin||rotation)row('Оборот вокруг оси',hours(Math.abs(spin||rotation)))
  if(spin<0)row('Вращение','Обратное')
  if((albedo??reflect)!=null)row('Геометрическое альбедо',num(albedo??reflect))
  if(H!=null)row('Абсолютная величина H',num(H)+' зв. вел.')
  const [a,e,i,w,n]=el
  const length=r=>sat?num(r*AU)+' км':num(r)+' а. е.'
  section(sat?'Орбита спутника':'Орбита вокруг Солнца')
  row('Тип траектории',e<1?'Эллипс':e===1?'Парабола':'Гипербола')
  if(e<1){
   const days=sat?360/o.el[7]:year?year*365.25:365.2569*a**1.5
   row('Период обращения',days>730?num(days/365.25)+' г.':hours(days*24))
   row('Большая полуось',length(a),'semimajor')
  }
  row(sat?'Перицентр':'Перигелий',length(e===1?a:a*(1-e)),'peri')
  if(e<1)row(sat?'Апоцентр':'Афелий',length(a*(1+e)),'apo')
  row('Эксцентриситет',num(e),'ecc')
  const angle=v=>num((v%360+360)%360)+'°'
  row('Наклонение',num(Math.abs(i))+'°','inc')
  row('Долгота восходящего узла',angle(n+(i<0?180:0)),'node')
  row('Аргумент перицентра',angle(w+(i<0?180:0)),'arg')
  if(o.el)row(o.comet?'Прохождение перигелия':'Эпоха элементов','JD '+numJD(o.el[6]))
  if(media?.mesh)rows.push('<a href="observations/sources.html#'+media.mesh.split('/')[1].replace('.mesh','.cmod')+'" target="_blank" rel="noopener">Форма по данным наблюдений ↗</a>')
  else if(o.index>=11&&media?.map)rows.push('<p>Карта наложена на сферу. Форма тела и участки с неполным покрытием приближённые.</p>')
  if(sat)rows.push('<p>Углы приведены в опорной плоскости из таблицы JPL для этого спутника.</p>')
  if(o.index===3)rows.push('<p>В расчёте орбиты используется центр масс Земли и Луны.</p>')
 }
 const url=sun?'https://science.nasa.gov/sun/facts/':sat?'https://ssd.jpl.nasa.gov/sats/phys_par/':o.designation?'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr='+encodeURIComponent(o.designation):'https://ssd.jpl.nasa.gov/planets/phys_par.html'
 rows.push('<a target="_blank" rel="noopener" href="'+url+'">'+(sun?'NASA Science':'NASA · JPL')+' ↗</a>')
 facts.innerHTML=rows.join('')
 panel.scrollTop=0
}
function numJD(t){return String(+(2451545+t).toFixed(5))}
export function updateReadings(o,el){
 const sat=o.parent,r=sat?o.group.position.distanceTo(sat.group.position):o.group.position.length()
 const [a,e,i,w,n]=el
 if(!o.el){
  const values={semimajor:a,peri:a*(1-e),apo:a*(1+e),ecc:e,inc:Math.abs(i),node:((n+(i<0?180:0))%360+360)%360,arg:((w+(i<0?180:0))%360+360)%360}
  for(const [id,value] of Object.entries(values)){
   const field=document.getElementById(id)
   const text=num(value)+(['semimajor','peri','apo'].includes(id)?' а. е.':id==='ecc'?'':'°')
   if(field.textContent!==text)field.textContent=text
  }
 }
 const rate=sat?o.el[7]*Math.PI/180:0
 const mu=sat?rate**2*a**3:.01720209895**2
 const speed=Math.sqrt(Math.max(0,mu*(2/r-(e===1?0:1/a))))*AU/86400
 document.getElementById('separation').textContent=sat?num(r*AU)+' км':num(r)+' а. е.'
 document.getElementById('velocity').textContent=num(speed)+' км/с'
}
