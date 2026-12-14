const $ = id => document.getElementById(id)
const groups = ['鲜切肉类','猪骨系列','猪脚与副产','内脏系列']
const seeds = [
  ['精品五花肉',22],['标准五花肉',13],['前腿肉',10.5],['后腿肉',9.5],['瘦肉',12],
  ['梅花肉（纯瘦）',17],['带皮带肥梅花肉',13],['小里脊',18],['猪颈肉',21],['带皮肥肉',5],
  ['排骨',25],['肋排',35],['筒骨',16,'个'],['尾骨',16],['扇骨',16,'个'],['梅花排骨',16],['上排骨',14],['三叉骨',14,'个'],
  ['猪脚',13,'个',12],['猪头骨',7,'个'],['猪头皮（不带下巴）',8,'个'],['猪耳朵',21,'个'],['猪舌头',17,'个'],['原味／黑椒香肠',40,'包'],
  ['大肠',9],['小肠',9],['猪心',17,'个'],['猪肚',40,'个'],['猪肝',9],['猪腰',30,'个']
]
const paths = {
  plus:'M12 5v14M5 12h14',close:'M6 6l12 12M18 6 6 18',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
  image:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l6-6 4 4 3-3 5 5M16 7a1 1 0 1 1 0 2 1 1 0 0 1 0-2',
  edit:'M4 20l4-1 12-12q1-1 0-2l-1-1q-1-1-2 0L5 16ZM14 7l3 3M13 20h7',
  settings:'M3 7h3m5 0h10M3 17h10m5 0h3M6 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0m7 10a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  date:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18',
  expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  eye:'M2 12q10-16 20 0-10 16-20 0ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  check:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M8 12l3 3 5-6',
  sort:'M7 4v16m0 0-3-3m3 3 3-3M17 20V4m0 0-3 3m3-3 3 3',
  up:'M12 19V5m-6 6 6-6 6 6',
  down:'M12 5v14m-6-6 6 6 6-6',
  grip:'M6 8h12M6 12h12M6 16h12',
  done:'M5 13l4 4L19 7'
}
const photoSrc = src => src || 'logo.png'
function normalizeGroupOrder(order){
  const ids=groups.map((_,i)=>i)
  if(!Array.isArray(order))return ids
  const seen=new Set(), clean=[]
  for(const raw of order){
    const id=Number(raw)
    if(Number.isInteger(id)&&id>=0&&id<groups.length&&!seen.has(id)){seen.add(id);clean.push(id)}
  }
  for(const id of ids)if(!seen.has(id))clean.push(id)
  return clean
}
const icon = key => '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="'+paths[key]+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i))
const key = 'fdd-price-v1'
const now = new Date()
const today = new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
const defaultTitle='猪肉价目表'
let data = {title:defaultTitle,note:'图片为装盘示意，零售价格以当天确认为准。',date:today,
  groupOrder: groups.map((_,i)=>i),
  items: seeds.map(([name,price,unit='斤',second],i)=>({
    name,price:String(price),unit,second:second==null?null:String(second),
    photo:'photos/'+i+'.jpg',group:i<10?0:i<18?1:i<24?2:3,on:true
  }))
}
let group=-1, sorting=false, sortMode='items', flashTarget=null, editing, photo, redrawTimer, toastTimer, writeFailed=false
function notify(msg){
  $('toast').textContent=msg
  $('toast').hidden=false
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>$('toast').hidden=true,3500)
}
try{
  const last=JSON.parse(localStorage.getItem(key))
  if(last && Array.isArray(last.items)){
    data=last
    data.groupOrder=normalizeGroupOrder(last.groupOrder)
    // Only migrate the old default once; users can still type it back later.
    if(!last.titleVersion && last.title==='猪肉零售价目表')data.title=defaultTitle
    if(last.savedDay!==today)data.date=today
  }
}catch{notify('无法读取上次记录，请核对商品价格')}
function persist(){
  data.titleVersion=2
  data.savedDay=today
  try{
    localStorage.setItem(key,JSON.stringify(data))
    $('saved').innerHTML=icon('check')+'已保存到本机'
    $('saved').className=''
    writeFailed=false
  }catch{
    $('saved').textContent='未保存到本机'
    $('saved').className='fail'
    if(!writeFailed)notify('本机存储不可用或空间不足，请及时保存价目图')
    writeFailed=true
  }
}
function orderedItems(){
  return data.groupOrder.flatMap(g=>data.items.filter(i=>i.group===g))
}
function visible(){
  const q=sorting?'':$('search').value.trim()
  const list=group<0?orderedItems():data.items.filter(i=>i.group===group)
  return q?list.filter(i=>i.name.includes(q)):list
}
const valid = value => /^\d{1,4}(?:\.\d{1,2})?$/.test(value)
function update(){
  const list=visible()
  const n=list.filter(i=>i.on).length
  const total=data.items.filter(i=>i.on).length
  $('count').textContent=sorting&&sortMode==='groups'?'共 '+groups.length+' 个分类':'共 '+list.length+' 款'
  $('selected').innerHTML='已选 <b>'+total+'</b> 款'
  $('all').disabled=!list.length
  $('all').checked=!!n&&n===list.length
  $('all').indeterminate=n>0&&n<list.length
  $('day').textContent=data.date.replaceAll('-','.')
  $('date').value=data.date
  clearTimeout(redrawTimer)
  redrawTimer=setTimeout(()=>drawPoster($('poster'),data,groups).catch(err=>notify(err.message)),140)
}
function change(){
  persist()
  update()
}
function resizeName(el){
  el.style.height='44px'
  el.style.height=Math.max(44,el.scrollHeight+2)+'px'
}
function resizeNames(){document.querySelectorAll('.product textarea').forEach(resizeName)}
window.addEventListener('resize',resizeNames)
function renderTabs(){
  const tabs=$('tabs')
  tabs.replaceChildren()
  ;[-1,...data.groupOrder].forEach(g=>{
    const tab=document.createElement('button')
    tab.type='button'
    tab.textContent=g<0?'全部':groups[g]
    tab.dataset.group=String(g)
    tab.setAttribute('aria-pressed',String(group===g))
    tab.onclick=()=>{
      group=g
      render()
      $('rows').scrollTop=0
      if(scrollY>0)window.scrollTo(0,0)
    }
    tabs.append(tab)
  })
}
function renderCategoryOptions(){
  const sel=$('category')
  const prev=sel.value
  sel.replaceChildren()
  data.groupOrder.forEach(g=>sel.add(new Option(groups[g],g)))
  if(prev!=='')sel.value=prev
}
function syncSortUI(){
  const panel=document.querySelector('.panel.editor')
  panel.classList.toggle('sorting',sorting)
  panel.classList.toggle('sorting-groups',sorting&&sortMode==='groups')
  const btn=$('sort')
  btn.className=sorting?'add':'outline'
  btn.setAttribute('aria-pressed',String(sorting))
  btn.innerHTML=icon(sorting?'done':'sort')+(sorting?'完成排序':'调整顺序')
  $('add').hidden=sorting
  $('sortBar').hidden=!sorting
  $('sortItems').setAttribute('aria-selected',String(sortMode==='items'))
  $('sortGroups').setAttribute('aria-selected',String(sortMode==='groups'))
  $('sortTip').textContent=sortMode==='groups'
    ?'调整分类分段顺序，不会更改商品所属分类'
    :'同类商品内调整先后，点箭头或按住左侧拖动'
}
function moveItem(item,delta){
  const indices=[]
  data.items.forEach((entry,idx)=>{if(entry.group===item.group)indices.push(idx)})
  const pos=indices.findIndex(idx=>data.items[idx]===item)
  const nextPos=pos+delta
  if(pos<0||nextPos<0||nextPos>=indices.length)return false
  const a=indices[pos], b=indices[nextPos]
  ;[data.items[a],data.items[b]]=[data.items[b],data.items[a]]
  flashTarget=item
  persist()
  render()
  return true
}
function reorderGroupItems(groupId,nextItems){
  const indices=[]
  data.items.forEach((entry,idx)=>{if(entry.group===groupId)indices.push(idx)})
  if(indices.length!==nextItems.length)return
  let changed=false
  indices.forEach((idx,k)=>{
    if(data.items[idx]!==nextItems[k])changed=true
    data.items[idx]=nextItems[k]
  })
  if(!changed)return
  persist()
  render()
}
function moveGroup(groupId,delta){
  const pos=data.groupOrder.indexOf(groupId)
  const nextPos=pos+delta
  if(pos<0||nextPos<0||nextPos>=data.groupOrder.length)return false
  ;[data.groupOrder[pos],data.groupOrder[nextPos]]=[data.groupOrder[nextPos],data.groupOrder[pos]]
  flashTarget='g:'+groupId
  persist()
  render()
  return true
}
function reorderGroups(nextOrder){
  const clean=normalizeGroupOrder(nextOrder)
  if(clean.every((g,i)=>g===data.groupOrder[i]))return
  data.groupOrder=clean
  persist()
  render()
}
function bindDrag(container,onCommit){
  container.querySelectorAll('.drag-handle').forEach(handle=>{
    handle.onpointerdown=e=>{
      if(e.pointerType==='mouse'&&e.button!==0)return
      const row=handle.closest('.sort-row')
      if(!row||container.querySelectorAll(':scope > .sort-row').length<2)return
      e.preventDefault()
      try{handle.setPointerCapture(e.pointerId)}catch{}
      let startY=e.clientY
      const pointerId=e.pointerId
      row.classList.add('dragging')
      document.body.classList.add('sorting-drag')
      const onMove=ev=>{
        if(ev.pointerId!==pointerId)return
        row.style.transform='translateY('+(ev.clientY-startY)+'px)'
        const prev=row.previousElementSibling
        if(prev&&prev.classList.contains('sort-row')){
          const rect=prev.getBoundingClientRect()
          if(ev.clientY<rect.top+rect.height/2){
            const before=row.getBoundingClientRect().top
            container.insertBefore(row,prev)
            startY+=row.getBoundingClientRect().top-before
            row.style.transform='translateY('+(ev.clientY-startY)+'px)'
          }
        }
        const next=row.nextElementSibling
        if(next&&next.classList.contains('sort-row')){
          const rect=next.getBoundingClientRect()
          if(ev.clientY>rect.top+rect.height/2){
            const before=row.getBoundingClientRect().top
            container.insertBefore(next,row)
            startY+=row.getBoundingClientRect().top-before
            row.style.transform='translateY('+(ev.clientY-startY)+'px)'
          }
        }
      }
      const onEnd=ev=>{
        if(ev.pointerId!==pointerId)return
        window.removeEventListener('pointermove',onMove)
        window.removeEventListener('pointerup',onEnd)
        window.removeEventListener('pointercancel',onEnd)
        row.style.transform=''
        row.classList.remove('dragging')
        document.body.classList.remove('sorting-drag')
        const order=Array.from(container.children).filter(el=>el.classList.contains('sort-row'))
        onCommit(order)
      }
      window.addEventListener('pointermove',onMove)
      window.addEventListener('pointerup',onEnd)
      window.addEventListener('pointercancel',onEnd)
    }
  })
}
function formatSortPrice(item){
  if(item.second!=null)return '前脚 ¥'+(item.price||'—')+' · 后脚 ¥'+(item.second||'—')+' / '+item.unit
  return '¥'+(item.price||'—')+' / '+item.unit
}
function renderSort(){
  const rows=$('rows')
  rows.replaceChildren()
  if(sortMode==='groups'){
    const list=document.createElement('div')
    list.className='sort-list sort-groups'
    data.groupOrder.forEach((g,idx)=>{
      const members=data.items.filter(i=>i.group===g)
      const onCount=members.filter(i=>i.on).length
      const preview=members.slice(0,3).map(i=>i.name||'未命名').join('、')+(members.length>3?' 等':'')
      const card=document.createElement('div')
      card.className='sort-row sort-group-card'+(flashTarget==='g:'+g?' moved':'')
      card.dataset.groupId=String(g)
      card.innerHTML='<button type="button" class="drag-handle">'+icon('grip')+'</button><span class="sort-index">'+(idx+1)+'</span><div class="sort-info"><div class="sort-name"></div><div class="sort-meta"></div></div><div class="sort-ops"><button type="button" class="move-btn up">'+icon('up')+'</button><button type="button" class="move-btn down">'+icon('down')+'</button></div>'
      card.querySelector('.drag-handle').setAttribute('aria-label','拖动调整'+groups[g]+'顺序')
      card.querySelector('.sort-name').textContent=groups[g]
      card.querySelector('.sort-meta').textContent='共 '+members.length+' 款（已选 '+onCount+'）'+(preview?' · '+preview:'')
      const up=card.querySelector('.up'), down=card.querySelector('.down')
      up.setAttribute('aria-label','上移分类'+groups[g])
      down.setAttribute('aria-label','下移分类'+groups[g])
      up.disabled=idx===0
      down.disabled=idx===data.groupOrder.length-1
      up.onclick=()=>moveGroup(g,-1)
      down.onclick=()=>moveGroup(g,1)
      list.append(card)
    })
    rows.append(list)
    bindDrag(list,els=>{
      const next=els.map(el=>Number(el.dataset.groupId))
      reorderGroups(next)
    })
  }else{
    const targetGroups=group<0?data.groupOrder:[group]
    targetGroups.forEach(g=>{
      const members=data.items.filter(i=>i.group===g)
      const gPos=data.groupOrder.indexOf(g)
      const section=document.createElement('div')
      section.className='sort-section'
      if(group<0){
        const head=document.createElement('div')
        head.className='sort-section-head'+(flashTarget==='g:'+g?' moved':'')
        head.innerHTML='<span class="sort-section-title"></span><span class="sort-section-count"></span><div class="sort-ops"><button type="button" class="move-btn up">'+icon('up')+'</button><button type="button" class="move-btn down">'+icon('down')+'</button></div>'
        head.querySelector('.sort-section-title').textContent=groups[g]
        head.querySelector('.sort-section-count').textContent=members.length+' 款'
        const up=head.querySelector('.up'), down=head.querySelector('.down')
        up.setAttribute('aria-label','上移分类'+groups[g])
        down.setAttribute('aria-label','下移分类'+groups[g])
        up.disabled=gPos===0
        down.disabled=gPos===data.groupOrder.length-1
        up.onclick=()=>moveGroup(g,-1)
        down.onclick=()=>moveGroup(g,1)
        section.append(head)
      }
      const list=document.createElement('div')
      list.className='sort-list sort-items'
      const rowMap=new WeakMap()
      members.forEach((item,idx)=>{
        const row=document.createElement('div')
        row.className='sort-row'+(item.on?'':' is-off')+(flashTarget===item?' moved':'')
        row.innerHTML='<button type="button" class="drag-handle">'+icon('grip')+'</button><img class="sort-thumb" alt=""><div class="sort-info"><div class="sort-name"></div><div class="sort-meta"></div></div><div class="sort-ops"><button type="button" class="move-btn up">'+icon('up')+'</button><button type="button" class="move-btn down">'+icon('down')+'</button></div>'
        row.querySelector('.drag-handle').setAttribute('aria-label','拖动调整'+(item.name||'商品')+'顺序')
        const img=row.querySelector('.sort-thumb')
        img.src=photoSrc(item.photo)
        if(!item.photo)img.style.objectFit='contain'
        const nameEl=row.querySelector('.sort-name')
        nameEl.textContent=item.name||'未命名商品'
        if(!item.on){
          const tag=document.createElement('span')
          tag.className='off-tag'
          tag.textContent='未显示'
          nameEl.append(tag)
        }
        row.querySelector('.sort-meta').textContent=formatSortPrice(item)
        const up=row.querySelector('.up'), down=row.querySelector('.down')
        up.setAttribute('aria-label','上移'+(item.name||'商品'))
        down.setAttribute('aria-label','下移'+(item.name||'商品'))
        up.disabled=idx===0
        down.disabled=idx===members.length-1
        up.onclick=()=>moveItem(item,-1)
        down.onclick=()=>moveItem(item,1)
        rowMap.set(row,item)
        list.append(row)
      })
      if(!members.length)list.innerHTML='<p class="sort-empty">该分类暂无商品</p>'
      section.append(list)
      rows.append(section)
      if(members.length>1)bindDrag(list,els=>reorderGroupItems(g,els.map(el=>rowMap.get(el)).filter(Boolean)))
    })
  }
  const moved=rows.querySelector('.moved')
  if(moved)moved.scrollIntoView({block:'nearest'})
  flashTarget=null
  update()
}
function render(){
  renderTabs()
  syncSortUI()
  if(sorting)return renderSort()
  const rows=$('rows')
  rows.replaceChildren()
  visible().forEach(item=>{
    const row=document.createElement('div')
    row.className='row'
    row.innerHTML='<label><input type="checkbox"></label><div class="product"><button><img alt=""></button><textarea rows="1" maxlength="15" placeholder="输入品名" autocomplete="off"></textarea></div><div class="values"></div><span class="unit"></span><button class="pen">'+icon('edit')+'</button>'
    const box=row.querySelector('input')
    box.setAttribute('aria-label','选择'+item.name)
    box.checked=item.on
    box.onchange=()=>{item.on=box.checked;change()}
    row.querySelector('img').src=photoSrc(item.photo)
    if(!item.photo)row.querySelector('img').style.objectFit='contain'
    const name=row.querySelector('.product textarea')
    name.value=item.name
    name.setAttribute('aria-label',item.name+'品名')
    row.querySelector('.product button').setAttribute('aria-label','更换'+item.name+'图片')
    name.oninput=()=>{
      if(/[\r\n]/.test(name.value))name.value=name.value.replace(/[\r\n]/g,'')
      item.name=name.value.trim()
      resizeName(name)
      name.classList.toggle('invalid',!item.name)
      change()
    }
    name.onblur=()=>{name.value=item.name;name.scrollLeft=0}
    name.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)name.blur()}
    row.querySelector('.unit').textContent='/ '+item.unit
    row.querySelector('.pen').setAttribute('aria-label','编辑'+item.name)
    row.querySelectorAll('button').forEach(b=>b.onclick=()=>openEditor(item))
    for(const field of (item.second==null?['price']:['price','second'])){
      const tag=item.second==null?'':field==='price'?'前脚':'后脚'
      const wrap=document.createElement('div')
      wrap.className='money'
      wrap.innerHTML=(tag?'<small>'+tag+'</small>':'¥')+'<input inputmode="decimal" maxlength="7" autocomplete="off">'
      const input=wrap.querySelector('input')
      input.value=item[field]
      input.setAttribute('aria-label',item.name+tag+'价格')
      const validate=()=>wrap.classList.toggle('invalid',!valid(input.value))
      validate()
      input.onfocus=()=>input.select()
      input.oninput=()=>{
        input.value=input.value.replace('。','.').replace(',','.')
        item[field]=input.value
        validate()
        change()
      }
      input.onblur=()=>{
        if(!valid(input.value))notify('价格请填 0 至 9999.99，最多两位小数')
      }
      input.onkeydown=e=>{if(e.key==='Enter')input.blur()}
      row.querySelector('.values').append(wrap)
    }
    rows.append(row)
  })
  resizeNames()
  if(!rows.children.length) rows.innerHTML='<p class="empty">没有找到商品</p>'
  update()
}
$('sort').onclick=()=>{
  sorting=!sorting
  if(sorting)sortMode='items'
  render()
  $('rows').scrollTop=0
  if(scrollY>0)window.scrollTo(0,0)
}
$('sortItems').onclick=()=>{
  if(sortMode==='items')return
  sortMode='items'
  render()
  $('rows').scrollTop=0
}
$('sortGroups').onclick=()=>{
  if(sortMode==='groups')return
  sortMode='groups'
  render()
  $('rows').scrollTop=0
}
$('search').oninput=()=>{render();$('rows').scrollTop=0}
$('date').onchange=()=>{data.date=$('date').value||today;change()}
$('all').onchange=()=>{visible().forEach(i=>i.on=$('all').checked);persist();render()}
renderCategoryOptions()
;['斤','个','包','份','公斤','盒','袋','只','对','条','块','盘'].forEach(u=>$('unit').add(new Option(u,u)))
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close())
function openEditor(item){
  editing=item
  renderCategoryOptions()
  $('editTitle').textContent=item?'编辑商品':'新增商品'
  $('name').value=item?.name||''
  $('category').value=item?.group??(group<0?data.groupOrder[0]:group)
  $('unit').value=item?.unit||'斤'
  $('include').checked=item?.on??true
  $('upload').value=''
  photo=item?.photo||''
  $('thumb').src=photoSrc(photo)
  $('thumb').style.objectFit=photo?'cover':'contain'
  $('remove').hidden=!item
  $('prices').replaceChildren()
  for(const field of (item?.second==null?['price']:['price','second'])){
    const label=document.createElement('label')
    label.textContent=(item?.second==null?'零售价':field==='price'?'前脚':'后脚')+'（元）'
    const input=document.createElement('input')
    input.name=field
    input.inputMode='decimal'
    input.required=true
    input.pattern='[0-9]{1,4}([.][0-9]{1,2})?'
    input.placeholder='0.00'
    input.value=item?.[field]||''
    label.append(input)
    $('prices').append(label)
  }
  $('edit').showModal()
}
$('add').onclick=()=>openEditor(null)
$('upload').onchange=async()=>{
  const file=$('upload').files[0]
  if(!file)return
  const url=URL.createObjectURL(file)
  const save=$('editForm').querySelector('.primary')
  save.disabled=true
  try{
    const img=await picture(url)
    const size=Math.min(img.width,img.height)
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=360
    canvas.getContext('2d').drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,360,360)
    photo=canvas.toDataURL('image/jpeg',.85)
    $('thumb').src=photo
    $('thumb').style.objectFit='cover'
  }catch{alert('无法读取照片，请换一张 JPG 或 PNG 图片')}
  finally{URL.revokeObjectURL(url);pictures.delete(url);save.disabled=false}
}
$('editForm').onsubmit=e=>{
  e.preventDefault()
  const name=$('name').value.trim()
  if(!name)return alert('请填写商品名称')
  const values=new FormData(e.target)
  const next={name,photo,group:Number($('category').value),unit:$('unit').value,on:$('include').checked,price:values.get('price'),second:values.get('second')}
  if(editing)Object.assign(editing,next)
  else data.items.push(next)
  if(group!==-1)group=next.group
  $('search').value=''
  $('edit').close()
  persist()
  render()
  const row=$('rows').children[visible().indexOf(editing||next)]
  row?.scrollIntoView({block:'center'})
}
$('remove').onclick=()=>{
  if(!confirm('确定删除「'+editing.name+'」吗？'))return
  data.items=data.items.filter(i=>i!==editing)
  $('edit').close()
  persist()
  render()
}
$('settings').onclick=()=>{
  $('heading').value=data.title
  $('note').value=data.note
  $('config').showModal()
}
$('configForm').onsubmit=e=>{
  e.preventDefault()
  if(!$('heading').value.trim())return alert('请填写标题')
  data.title=$('heading').value.trim()
  data.note=$('note').value.trim()
  $('config').close()
  change()
}
const inWeChat=/MicroMessenger/i.test(navigator.userAgent)
const longPress='长按上方图片，选择「保存图片」或转发'
let shareFile

function prepareDownload(url){
  const link=$('download')
  link.href=url
  link.download='肥嘟嘟-'+data.date+'.jpg'
  $('saveHint').textContent=inWeChat?longPress:'点击「下载」保存完整高清价目图'
  shareFile=null
  // Prepare the exact JPEG before the tap so native sharing keeps its user gesture.
  if(!inWeChat||!navigator.share||!navigator.canShare)return
  try{
    const bytes=Uint8Array.from(atob(url.split(',')[1]),ch=>ch.charCodeAt(0))
    const file=new File([bytes],link.download,{type:'image/jpeg'})
    if(navigator.canShare({files:[file]}))shareFile=file
  }catch{ /* The download link and the long-press image still work. */ }
}
$('download').onclick=async event=>{
  if(!inWeChat)return
  if(!shareFile){
    if(!('download' in event.currentTarget))event.preventDefault()
    $('saveHint').textContent='若未弹出下载，请长按上方图片保存到相册'
    return
  }
  event.preventDefault()
  const current=shareFile
  try{
    await navigator.share({files:[current]})
  }catch(err){
    if(shareFile!==current||err.name==='AbortError')return
    shareFile=null
    $('saveHint').textContent='请长按上方图片保存，或再次点「下载」尝试直接下载'
  }
}
async function showImage(preview){
  const selected=data.items.filter(i=>i.on)
  if(!selected.length)return notify('请至少勾选一款商品')
  const bad=selected.find(i=>!i.name||!valid(i.price)||(i.second!=null&&!valid(i.second)))
  if(bad){
    sorting=false
    group=bad.group
    $('search').value=''
    render()
    const row=$('rows').children[visible().indexOf(bad)]
    const input=row.querySelector(!bad.name?'.product textarea':'.invalid input')
    input.scrollIntoView({block:'center'})
    input.focus()
    return notify(!bad.name?'请填写商品名称':'请检查「'+bad.name+'」的价格')
  }
  $('generate').disabled=true
  try{
    clearTimeout(redrawTimer)
    await drawPoster($('poster'),data,groups)
    const url=$('poster').toDataURL('image/jpeg',.95)
    if(!url.startsWith('data:image'))throw new Error('图片过长，请减少勾选的商品再生成')
    $('output').src=url
    prepareDownload(url)
    $('resultTitle').textContent=preview?'价目图预览':'竖版价目图已生成'
    $('result').showModal()
    document.querySelector('.full').scrollTop=0
  }catch(err){notify(err.message)}
  finally{$('generate').disabled=false}
}
$('poster').onclick=$('look').onclick=$('expand').onclick=()=>showImage(true)
$('generate').onclick=()=>showImage(false)
render()
persist()
