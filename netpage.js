// Network page: co-author graph, year slider, top co-authors, new co-authors per year, groups, table.
(() => {
  if (!$("#netfig") || typeof NET === "undefined") return;
  const L = {
    en:{papers:p=>p===1?"1 paper with me":`${p} papers with me`, since:y=>`first in ${y}`, upto:"Show collaborations up to",
        play:"Play", pause:"Pause", shown:(n,m)=>`${n} of ${m} co-authors`, groupline:(s,p)=>`${s} researchers, ${p} papers`,
        cols:["Co-author","Papers with me","First paper","Main theme"], newin:(n,y)=>`${n} new co-author${n===1?"":"s"} in ${y}`,
        links:n=>n===1?"linked to 1 co-author":`linked to ${n} co-authors`, total:p=>p===1?"1 article":`${p} articles`},
    es:{papers:p=>p===1?"1 artículo conmigo":`${p} artículos conmigo`, since:y=>`desde ${y}`, upto:"Mostrar colaboraciones hasta",
        play:"Reproducir", pause:"Pausa", shown:(n,m)=>`${n} de ${m} coautores`, groupline:(s,p)=>`${s} investigadores, ${p} artículos`,
        cols:["Coautor","Artículos conmigo","Primer artículo","Tema principal"], newin:(n,y)=>`${n} coautor${n===1?" nuevo":"es nuevos"} en ${y}`,
        links:n=>n===1?"vinculado a 1 coautor":`vinculado a ${n} coautores`, total:p=>p===1?"1 artículo":`${p} artículos`},
    ca:{papers:p=>p===1?"1 article amb mi":`${p} articles amb mi`, since:y=>`des del ${y}`, upto:"Mostra les col·laboracions fins al",
        play:"Reprodueix", pause:"Pausa", shown:(n,m)=>`${n} de ${m} coautors`, groupline:(s,p)=>`${s} investigadors, ${p} articles`,
        cols:["Coautor","Articles amb mi","Primer article","Tema principal"], newin:(n,y)=>`${n} coautor${n===1?" nou":"s nous"} el ${y}`,
        links:n=>n===1?"vinculat a 1 coautor":`vinculat a ${n} coautors`, total:p=>p===1?"1 article":`${p} articles`}
  }[LANG] || {};
  const themeName = k => tr((THEMES[k]||OTHER).short);
  const cvar = k => `var(--c-${THEMES[k]?k:"other"})`;
  const N = NET.nodes, E = NET.links, S = NET.stats;
  const years = NET.years.map(y=>y[0]);
  const neigh = N.map(()=>new Set());
  E.forEach(([a,b])=>{neigh[a].add(b);neigh[b].add(a);});

  // headline numbers
  $("#netstats").innerHTML = [[S.coauthors,"coauthors"],[S.repeat,"repeat"],[String(S.team).replace(".",LANG==="en"?".":","),"team"],[S.groups,"groups"]]
    .map(([v,k])=>`<div><b>${v}</b><span>${esc(NETTXT[k])}</span></div>`).join("");

  // ---- network figure ----
  const W=1000, H=640, M=48;
  const px = n => M + n.x*(W-2*M), py = n => M + (1-n.v)*(H-2*M);
  const r = n => 3 + Math.sqrt(n.p)*3.1;
  const labelled = new Set(N.slice(0,12).map((_,i)=>i));
  const svg = $("#netsvg");
  svg.setAttribute("viewBox",`0 0 ${W} ${H}`);
  const linkEls = E.map(([a,b,w,y])=>`<line class="lk" data-a="${a}" data-b="${b}" data-y="${y}" x1="${px(N[a]).toFixed(1)}" y1="${py(N[a]).toFixed(1)}" x2="${px(N[b]).toFixed(1)}" y2="${py(N[b]).toFixed(1)}" stroke-width="${Math.min(5,0.7+(w-1)*0.9).toFixed(2)}"/>`).join("");
  const nodeEls = N.map((n,i)=>`<circle class="nd" data-i="${i}" data-y="${n.y}" cx="${px(n).toFixed(1)}" cy="${py(n).toFixed(1)}" r="${r(n).toFixed(1)}" style="fill:${cvar(n.t)}"/>`).join("");
  const labEls = N.map((n,i)=>{
    const right = n.x < 0.82;
    return `<text class="lb${labelled.has(i)?" on":""}" data-i="${i}" data-y="${n.y}" x="${(px(n)+(right?1:-1)*(r(n)+4)).toFixed(1)}" y="${(py(n)+4).toFixed(1)}" text-anchor="${right?"start":"end"}">${esc(n.n)}</text>`;
  }).join("");
  svg.innerHTML = `<g class="links">${linkEls}</g><g class="nodes">${nodeEls}</g><g class="labels">${labEls}</g>`;

  const tip = $("#nettip"), fig = $("#netfig");
  let year = years[years.length-1], focus = -1;
  const visible = i => N[i].y <= year;
  function paint(){
    svg.querySelectorAll(".lk").forEach(l=>{
      const a=+l.dataset.a, b=+l.dataset.b, on=+l.dataset.y<=year;
      l.classList.toggle("off",!on);
      l.classList.toggle("hi", on && focus>=0 && (a===focus||b===focus));
      l.classList.toggle("dim", on && focus>=0 && a!==focus && b!==focus);
    });
    svg.querySelectorAll(".nd").forEach(c=>{
      const i=+c.dataset.i, on=visible(i);
      c.classList.toggle("off",!on);
      c.classList.toggle("dim", on && focus>=0 && i!==focus && !neigh[focus].has(i));
      c.classList.toggle("hi", i===focus);
    });
    // keep labels readable on small screens
    svg.style.setProperty("--lbfs", Math.min(30, 13*1000/Math.max(300, svg.clientWidth||1000)).toFixed(1)+"px");
  // labels: most-published first, skipping any that would overlap one already shown
    const labs=[...svg.querySelectorAll(".lb")];
    labs.forEach(t=>t.classList.remove("show"));
    const want=labs.filter(t=>{const i=+t.dataset.i; return visible(i) && (focus>=0 ? (i===focus || (neigh[focus].has(i) && labelled.has(i))) : labelled.has(i));});
    if(focus>=0) want.sort((a,b)=>(+b.dataset.i===focus)-(+a.dataset.i===focus));
    const boxes=[];
    want.forEach(t=>{
      t.classList.add("show");
      const bb=t.getBBox();
      if(boxes.some(o=>bb.x<o.x+o.width+2 && o.x<bb.x+bb.width+2 && bb.y<o.y+o.height && o.y<bb.y+bb.height)) t.classList.remove("show");
      else boxes.push(bb);
    });
    const n = N.filter((_,i)=>visible(i)).length;
    $("#netshown").textContent = L.shown(n, N.length);
  }
  function showTip(i, evt){
    const n=N[i], box=fig.getBoundingClientRect();
    const deg=[...neigh[i]].filter(visible).length;
    tip.innerHTML=`<b>${esc(n.n)}</b><span>${L.papers(n.p)}, ${L.since(n.y)}</span><span>${L.links(deg)}</span><span class="tt"><i style="background:${cvar(n.t)}"></i>${esc(themeName(n.t))}</span>`;
    tip.hidden=false;
    const c=svg.querySelector(`.nd[data-i="${i}"]`).getBoundingClientRect();
    let x=c.left-box.left+c.width/2+12, y=c.top-box.top-8;
    if(x>box.width-200) x=c.left-box.left-200;
    tip.style.left=Math.max(4,x)+"px"; tip.style.top=Math.max(4,y)+"px";
  }
  function setFocus(i){ focus=i; paint(); if(i>=0) showTip(i); else tip.hidden=true; }
  svg.addEventListener("pointerover",e=>{const c=e.target.closest(".nd"); if(c && !c.classList.contains("off")) setFocus(+c.dataset.i);});
  svg.addEventListener("pointerleave",()=>{ if(!pinned) setFocus(-1); });
  let pinned=false;
  svg.addEventListener("click",e=>{
    const c=e.target.closest(".nd");
    if(c && !c.classList.contains("off")){ pinned=true; setFocus(+c.dataset.i); } else { pinned=false; setFocus(-1); }
  });

  // year slider
  const sl=$("#netyear"), out=$("#netyearout");
  sl.min=years[0]; sl.max=years[years.length-1]; sl.value=year; out.textContent=year;
  sl.addEventListener("input",()=>{ year=+sl.value; out.textContent=year; if(focus>=0 && !visible(focus)) setFocus(-1); paint(); });
  const pb=$("#netplay"); let timer=null;
  pb.textContent=L.play;
  pb.addEventListener("click",()=>{
    if(timer){ clearInterval(timer); timer=null; pb.textContent=L.play; return; }
    let k=0; year=years[0]; sl.value=year; out.textContent=year; paint(); pb.textContent=L.pause;
    timer=setInterval(()=>{ k++; if(k>=years.length){clearInterval(timer);timer=null;pb.textContent=L.play;return;}
      year=years[k]; sl.value=year; out.textContent=year; paint(); }, 900);
  });
  $("#netupto").textContent=L.upto;

  // legend
  $("#netlegend").innerHTML=[...Object.keys(THEMES),"other"].map(k=>`<span><i style="background:${cvar(k)}"></i>${esc(themeName(k))}</span>`).join("");
  paint();
  addEventListener("resize", ()=>paint());

  // ---- most frequent co-authors (horizontal bars) ----
  const top=N.slice(0,12), maxp=top[0].p;
  $("#nettop").innerHTML=top.map(n=>`<li title="${esc(n.n)}: ${L.papers(n.p)}"><span class="nm">${esc(n.n)}</span><span class="bar"><i style="width:${(n.p/maxp*100).toFixed(1)}%"></i></span><span class="val">${n.p}</span></li>`).join("");

  // ---- new co-authors per year (vertical bars) ----
  const maxn=Math.max(...NET.years.map(y=>y[1]));
  $("#netgrowth").innerHTML=NET.years.map(([y,n,p])=>`<div class="col" title="${L.newin(n,y)}, ${L.total(p)}"><span class="v">${n}</span><span class="b"><i style="height:${(n/maxn*100).toFixed(1)}%"></i></span><span class="y">${String(y).slice(2).padStart(3,"’")}</span></div>`).join("");

  // ---- groups ----
  $("#netgroups").innerHTML=NET.groups.filter(g=>g.papers>=2).map(g=>{
    const d=NETGROUPS[g.lead[0]];
    return `<li><b>${esc(g.lead.slice(0,3).join("; "))}</b>${d?`<span>${esc(tr(d))}</span>`:""}<small>${L.groupline(g.size,g.papers)}</small></li>`;
  }).join("");

  // ---- table view ----
  $("#nettable").innerHTML=`<thead><tr>${L.cols.map((c,i)=>`<th${i===1||i===2?' class="num"':""}>${c}</th>`).join("")}</tr></thead><tbody>${
    N.map(n=>`<tr><td>${esc(n.n)}</td><td class="num">${n.p}</td><td class="num">${n.y}</td><td><i class="sw" style="background:${cvar(n.t)}"></i>${esc(themeName(n.t))}</td></tr>`).join("")}</tbody>`;

  // method note numbers
  document.querySelectorAll("[data-stat]").forEach(el=>{ el.textContent=String(S[el.dataset.stat]).replace(".",LANG==="en"?".":","); });
})();
