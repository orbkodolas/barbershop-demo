import {readFileSync as read, writeFileSync as write, readdirSync as ls} from 'node:fs'
const html=read('dist/index.html','utf8')
const file=type=>read('dist/assets/'+ls('dist/assets').find(k=>k.endsWith(type)),'utf8')
const mime={png:'image/png',jpeg:'image/jpeg',jpg:'image/jpeg',webm:'video/webm',mp3:'audio/mpeg',svg:'image/svg+xml'}
const data=Object.fromEntries(ls('dist/media').map(name=>[name,[mime[name.split('.').pop()],read('dist/media/'+name).toString('base64')]]))
const meta=['manrope','oswald'].map(n=>read('node_modules/@fontsource-variable/'+n+'/LICENSE','utf8')).join('\n')
const js='window.placeholderMedia=Object.fromEntries(Object.entries('+JSON.stringify(data)+').map(([key,[type,b64]])=>{const s=atob(b64),d=new Uint8Array(s.length);for(let i=0;i<s.length;i++)d[i]=s.charCodeAt(i);return [key,URL.createObjectURL(new Blob([d],{type}))]}));\n'+file('.js')
const out=html.replace('./media/mark.svg','data:image/svg+xml;base64,'+data['mark.svg'][1]).replace(/<script type="module".*?<\/script>/,'')
.replace(/<link rel="stylesheet".*?>/,()=>'<style>'+file('.css')+'</style>')
.replace('</body>',()=>'<script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script></body>')
write('barber-shop-demo.html',out+'\n<!--\n'+meta.replaceAll('--','—')+'\n-->')
