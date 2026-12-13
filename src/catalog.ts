export const route='https://www.google.com/maps/dir/?api=1&destination=46.5617431,20.6662029'
export const local=(window as Window & {iconMedia?:Record<string,string>}).iconMedia
export const media=(key:string)=>local?.[key]??'./icon/'+key
export const address='5900 Orosháza, Kossuth Lajos utca 28.'
export const crew=[
  {id:'roland',name:'Roland',role:'Master barber',reviews:175,works:[2,4,3,1]},
  {id:'marko',name:'Márkó',role:'Master barber',reviews:176,works:[5,1,7,2,4,6,8,3]},
  {id:'gergo',name:'Gergő',role:'Barber',reviews:206,works:[6,1,4,2,5,3]},
  {id:'roli',name:'Roli',role:'Beginner barber',reviews:24,works:[1,10,8,11,4,5,6,2,7,9,3]}
]
export const services=[
  ['Hajvágás','45–60','4 600 – 6 500','Klasszikus forma vagy friss átmenet? Mutasd meg, milyen fazont szeretnél.'],
  ['Hajvágás és szakálligazítás','60–75','6 100 – 8 500','Ha a hajad és a szakállad formáját is szeretnéd egy alkalommal rendbe tenni.'],
  ['Szakálligazítás','30–45','3 600 – 5 000','A szakállad hossza, formája és kontúrja, hajvágás nélkül.'],
  ['Hosszú vagy kreatív hajvágás','60–75','5 100 – 7 000','Hosszabb hajhoz vagy olyan fazonváltáshoz, ami több időt igényel.'],
  ['Basic / diák hajvágás','45','5 100 – 6 000','A diák hajvágás 16 éves korig választható.'],
  ['Apa-fia hajvágás','90–120','8 100 – 11 000','Két hajvágás, egy közös foglalás.']
]

export const workFile=(id:string,n:number)=>id+n+(id==='marko'&&n===3?'.png':'.jpeg')
