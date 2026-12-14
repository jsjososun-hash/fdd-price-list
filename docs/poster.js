// Keep the preview and the saved JPEG on the same drawing path.
const pictures = new Map()
function picture(url) {
  if (!pictures.has(url)) {
    pictures.set(url, new Promise((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = () => { pictures.delete(url); reject(new Error('有图片未能加载，请检查网络后重试')) }
      image.src = url
    }))
  }
  return pictures.get(url)
}

async function drawPoster(canvas, data, groups) {
  const chosen = data.items.filter(item => item.on)
  const rawOrder = Array.isArray(data.groupOrder) ? data.groupOrder : []
  const order = [...new Set([...rawOrder.filter(i => Number.isInteger(i) && i >= 0 && i < groups.length), ...groups.map((_, i) => i)])]
  const sections = order.map(i => ({
    name: groups[i], items: chosen.filter(item => item.group === i)
  })).filter(section => section.name && section.items.length)
  const [bg, logo, ...images] = await Promise.all(['pork.jpg', 'logo.png', ...chosen.map(i => i.photo || 'logo.png')].map(picture))
  const photos = new Map(chosen.map((item,i) => [item, images[i]]))
  const height = Math.max(1460, 310 + sections.reduce((sum, s) => sum + 110 + Math.ceil(s.items.length/2)*190,0) + 188)
  const scale = Math.min(1, 7900/height)
  canvas.width = Math.round(1080*scale)
  canvas.height = Math.ceil(height*scale)
  const ctx = canvas.getContext('2d')
  ctx.scale(scale,scale)
  const wine = '#90202a', ink = '#38221d'
  function box(x,y,w,h,r,color) {
    ctx.beginPath()
    ctx.moveTo(x+r,y)
    ctx.arcTo(x+w,y,x+w,y+h,r)
    ctx.arcTo(x+w,y+h,x,y+h,r)
    ctx.arcTo(x,y+h,x,y,r)
    ctx.arcTo(x,y,x+w,y,r)
    ctx.closePath()
    ctx.fillStyle=color
    ctx.fill()
  }
  function label(value,x,y,size,color=ink,weight=600,width=1000,align='left',family='sans-serif') {
    ctx.fillStyle=color
    ctx.textAlign=align
    ctx.textBaseline='middle'
    ctx.font=weight+' '+size+'px '+family
    ctx.fillText(value,x,y,width)
  }
  box(0,0,1080,height,0,'#fff8ec')
  ctx.drawImage(bg,0,-26,1080,360)
  const wash=ctx.createLinearGradient(0,0,625,0)
  wash.addColorStop(0,'#fff7e9')
  wash.addColorStop(.72,'rgba(255,247,233,.66)')
  wash.addColorStop(1,'rgba(255,247,233,0)')
  box(0,0,1080,310,0,wash)
  ctx.drawImage(logo,48,38,330,79)
  label(data.title,46,188,76,'#64131a',750,526,'left','"Songti SC","STSong",serif')
  const [year,month,day]=data.date.split('-')
  label(year+' 年 '+month+' 月 '+day+' 日',51,265,32,'#75452f',550)
  box(0,304,1080,height-304,0,'#fff8ec')
  box(0,304,1080,6,0,wine)
  let top=310
  for (const section of sections) {
    box(36,top+28,11,48,5,wine)
    label(section.name,68,top+55,44,wine,700)
    const start=88+46*section.name.length
    box(start,top+52,1040-start,2,1,'#d9bd95')
    box(1036,top+47,11,11,5,'#c4985a')
    top+=110
    section.items.forEach((item,index)=>{
      const x=32+(index%2)*516, y=top+Math.floor(index/2)*190
      box(x,y,500,174,20,'#eddfcc')
      box(x+2,y+2,496,170,18,'#fffefd')
      ctx.save()
      box(x+14,y+14,146,146,15,'#fffbf3')
      ctx.clip()
      if(item.photo) ctx.drawImage(photos.get(item),x+14,y+14,146,146)
      else ctx.drawImage(logo,x+17,y+70,140,34)
      ctx.restore()
      const words = Array.from(item.name)
      const bracket=words.indexOf('（')
      const split=bracket>0 && bracket<=8 && words.length-bracket<=8 ? bracket : Math.ceil(words.length/2)
      const lines = words.length>8 ? [words.slice(0,split).join(''),words.slice(split).join('')] : [item.name]
      const left=x+181
      lines.forEach((line,k)=>label(line,left,y+(lines.length===1?(item.second!=null?35:52):24+35*k),lines.length===1?38:32,ink,650,307))
      const price=(val,tag,cy)=>{
        const small=!!tag
        if(tag) label(tag,left,cy,27,'#755e50')
        const px=left+(tag?66:0)
        const text=val===''?'—':'¥'+Number(val)
        const width=small?163:224
        label(text,px,cy,small?40:56,wine,750,width)
        const len=Math.min(width,ctx.measureText(text).width)
        label('/'+item.unit,px+len+6,cy+4,26,'#825044',500,70)
      }
      if(item.second!=null) {
        price(item.price,'前脚',y+(lines.length>1?100:87))
        price(item.second,'后脚',y+139)
      } else price(item.price,'',y+122)
    })
    top+=Math.ceil(section.items.length/2)*190
  }
  if (!chosen.length) label('勾选商品后预览价目图',540,730,42,'#886d57',500,990,'center')
  const foot=height-162
  box(34,foot,1012,2,1,'#e6caa5')
  label('每日鲜切   ·   源头直供   ·   品质保障',540,foot+49,34,wine,650,980,'center')
  const note=Array.from(data.note.replace(/\s+/g,' '))
  for(let i=0;i<note.length;i+=30) label(note.slice(i,i+30).join(''),540,foot+101+i*1.2,30,'#68503d',450,994,'center')
}
