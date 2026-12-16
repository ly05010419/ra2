const folder=document.querySelector('#view').getAttribute('src').split('/')[0]+'/'
const buttons = document.querySelectorAll('button')
function show(index){
  const file=folder+(index===5?'base.png':'round-'+(index+1)+'.png')
  document.querySelector('#view').src=file
  document.querySelector('#full').href=file
  document.querySelector('p').textContent=notes[index]
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
}
buttons.forEach((button,index)=>button.onclick=()=>show(index))
show(4)
const slider=document.querySelector('input'),stage=document.querySelector('figure')
const [left,right]=stage.querySelectorAll('b')
slider.oninput=()=>{
  stage.style.setProperty('--split',slider.value+'%')
  left.hidden=slider.valueAsNumber<20
  right.hidden=slider.valueAsNumber>80
}
if(location.protocol==='file:')document.querySelector('#open').hidden=true
