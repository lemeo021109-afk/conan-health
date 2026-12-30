
const form=document.getElementById('chatForm');
const input=document.getElementById('messageInput');
const chatArea=document.getElementById('chatArea');
const welcome=document.getElementById('welcome');
const sendButton=document.getElementById('sendButton');
let history=[];

function addMessage(text,role){
  const div=document.createElement('div');
  div.className='msg '+role;
  div.textContent=text;
  chatArea.appendChild(div);
  div.scrollIntoView({behavior:'smooth',block:'end'});
  return div;
}

async function sendMessage(text){
  const question=text.trim();
  if(!question||sendButton.disabled) return;
  welcome.style.display='none';
  addMessage(question,'user');
  history.push({role:'user',content:question});
  history=history.slice(-20);
  input.value=''; input.style.height='auto';
  sendButton.disabled=true;
  const typing=addMessage('Conan đang phân tích manh mối...','assistant typing');
  try{
    const res=await fetch('/api/chat',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({messages:history})
    });
    const data=await res.json().catch(()=>({}));
    if(!res.ok) throw new Error(data.error||'Có lỗi xảy ra, thử lại sau nhé.');
    typing.remove();
    addMessage(data.reply,'assistant');
    history.push({role:'assistant',content:data.reply});
    history=history.slice(-20);
  }catch(err){
    typing.remove();
    addMessage(err.message,'assistant error');
    history.pop();
  }finally{
    sendButton.disabled=false;
    input.focus();
  }
}

form.addEventListener('submit',e=>{e.preventDefault();sendMessage(input.value);});
input.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();form.requestSubmit();}
});
input.addEventListener('input',()=>{
  input.style.height='auto';
  input.style.height=Math.min(input.scrollHeight,140)+'px';
});
document.querySelectorAll('[data-prompt]').forEach(btn=>{
  btn.addEventListener('click',()=>sendMessage(btn.dataset.prompt));
});
