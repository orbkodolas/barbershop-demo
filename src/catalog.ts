export const route='https://orbkodolas.github.io/portfolio/contact'
export const local=(window as Window & {placeholderMedia?:Record<string,string>}).placeholderMedia
export const media=(key:string)=>local?.[key]??'./media/'+key
export const address='1171 Budapest, Example utca 1. (XVII. kerület)'
export const crew=[
  {id:'barber1',name:'Dávid',role:'Master barber',reviews:120,works:[1,2,3,4]},
  {id:'barber2',name:'Zoli',role:'Master barber',reviews:118,works:[1,2,3,4,5,6,7,8]},
  {id:'barber3',name:'Dénes',role:'Barber',reviews:132,works:[1,2,3,4,5,6]},
  {id:'barber4',name:'Krisz',role:'Beginner barber',reviews:36,works:[1,2,3,4,5,6,7,8,9,10,11]}
]
export const services=[
  ['Hajvágás','45–60','4 600 – 6 500','Klasszikus forma vagy friss átmenet? Mutasd meg, milyen fazont szeretnél.'],
  ['Hajvágás és szakálligazítás','60–75','6 100 – 8 500','Ha a hajad és a szakállad formáját is szeretnéd egy alkalommal rendbe tenni.'],
  ['Szakálligazítás','30–45','3 600 – 5 000','A szakállad hossza, formája és kontúrja, hajvágás nélkül.'],
  ['Hosszú vagy kreatív hajvágás','60–75','5 100 – 7 000','Hosszabb hajhoz vagy olyan fazonváltáshoz, ami több időt igényel.'],
  ['Basic / diák hajvágás','45','5 100 – 6 000','A diák hajvágás 16 éves korig választható.'],
  ['Apa-fia hajvágás','90–120','8 100 – 11 000','Két hajvágás, egy közös foglalás.']
]

export const workFile=(id:string,n:number)=>id+'-'+n+'.jpg'
