function r(t){const e=t==null?"":String(t),o=/^[=+\-@\t\r]/.test(e)?`'${e}`:e;return/[",\n\r]/.test(o)?`"${o.replace(/"/g,'""')}"`:o}function a(t,e){const o=e.map(c=>r(c.label)).join(","),s=t.map(c=>e.map(n=>r(n.value(c))).join(",")).join(`\r
`);return`${o}\r
${s}`}function d(t,e,o){const s=new Blob(["\uFEFF",a(e,o)],{type:"text/csv;charset=utf-8"}),c=URL.createObjectURL(s),n=document.createElement("a");n.href=c,n.download=t.endsWith(".csv")?t:`${t}.csv`,document.body.appendChild(n),n.click(),n.remove(),setTimeout(()=>URL.revokeObjectURL(c),1e3)}const i=t=>t?new Date(t).toISOString().slice(0,10):"";export{d,i};
//# sourceMappingURL=csv-B_XCHqeh.js.map
