/* The Marks: drifting dust in the candlelight. No storage, no network. */
(function(){
  var c=document.querySelector("canvas.sy-dust");
  if(!c||(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches))return;
  var x=c.getContext("2d"),w=0,h=0,P=[],on=true,N=46;
  function size(){var r=c.getBoundingClientRect();w=c.width=Math.max(1,r.width|0);h=c.height=Math.max(1,r.height|0)}
  function seed(){P=[];for(var i=0;i<N;i++)P.push({x:Math.random()*w,y:Math.random()*h,r:Math.random()*1.3+.3,vx:(Math.random()-.5)*.12,vy:-Math.random()*.16-.02,a:Math.random()*.5+.15})}
  function tick(){if(!on)return;x.clearRect(0,0,w,h);for(var i=0;i<P.length;i++){var p=P[i];p.x+=p.vx;p.y+=p.vy;if(p.y<-4){p.y=h+4;p.x=Math.random()*w}if(p.x<-4)p.x=w+4;if(p.x>w+4)p.x=-4;
    x.beginPath();x.fillStyle="rgba(255,214,168,"+p.a+")";x.arc(p.x,p.y,p.r,0,6.283);x.fill()}requestAnimationFrame(tick)}
  size();seed();tick();
  addEventListener("resize",function(){size();seed()});
  document.addEventListener("visibilitychange",function(){on=!document.hidden;if(on)tick()});
})();
