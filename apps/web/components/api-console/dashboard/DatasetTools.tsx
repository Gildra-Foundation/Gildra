"use client";
import {useState} from "react";
import {requestJSON, useConsoleRequest} from "../client";
import {useConsoleText} from "../consoleLocale";
import {Button} from "@/components/ui/button";

export function DatasetTools({slug,refreshKey}:{slug:string;refreshKey:number}) {
  const ct=useConsoleText();
  const [hours,setHours]=useState(0);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [page,setPage]=useState(1);
  const region=slug.startsWith("mplus-leaderboard-");
  const unavailable=["tierlist-archon","tierlist-icyveins"].includes(slug);
  const custom=unavailable || ["tierlist-wowhead","tierlist-wowgg"].includes(slug);
  const base="/v1/admin/datasets/"+encodeURIComponent(slug);
  const records=useConsoleRequest<{rows:Record<string,unknown>[]}>(custom?null:base+"/records?page="+page,{refreshKey});
  async function schedule(){
    if(!window.confirm(ct(region?"Запланировать сбор для всех четырёх регионов?":"Запланировать обновление набора?")))return;
    setBusy(true);
    try {
      const job=await requestJSON<{job:number;scheduled:string}>(base+"/schedule?hours="+hours,{method:"POST",headers:{"X-Console-Action":"schedule"},retries:0});
      setMessage(ct("В очереди")+" #"+job.job+" · "+new Date(job.scheduled).toLocaleString());
    } catch(e){setMessage(e instanceof Error?e.message:ct("Ошибка"))}
    finally{setBusy(false)}
  }
  return <section className="space-y-3 border border-[#2b3240] bg-[#11151d] p-5 text-sm">
    {unavailable?<p className="text-amber-300">{ct("Источник ограничил доступ. Сохранены последние проверенные данные.")}</p>:
    <div className="flex flex-wrap items-center gap-3">
      <label>{ct("Разовый сбор")} <select className="bg-[#1b2431] p-2" value={hours} onChange={e=>setHours(Number(e.target.value))}>
        <option value={0}>{ct("Сейчас")}</option><option value={1}>{ct("Через час")}</option><option value={6}>{ct("Через 6 часов")}</option>
      </select></label>
      <Button disabled={busy} onClick={schedule}>{ct(region?"Обновить все регионы":"Поставить в очередь")}</Button>
      <span role="status">{message}</span>
    </div>}
    {!custom && <><div className="flex items-center gap-4">
      <h3 className="mr-auto">{ct("Записи датасета")} · {page}</h3>
      <Button disabled={page===1||records.loading} onClick={()=>setPage(page-1)}>{ct("Назад")}</Button>
      <Button disabled={records.loading||(records.data?.rows.length??0)<=25} onClick={()=>setPage(page+1)}>{ct("Далее")}</Button>
    </div>
    {records.loading?ct("Загрузка"):records.error||records.data?.rows.slice(0,25).map((r,i)=><details key={page+"-"+i} className="border-t border-[#2b3240] pt-2">
      <summary className="cursor-pointer">{(page-1)*25+i+1}. {[r.name,r.realm,r.score,r.class_name??r.class_slug,r.spec_name??r.spec_slug,r.tier,r.presence,r.rg,r.dg,r.lv,r.at].filter(v=>v!=null).map(String).join(" · ")}</summary>
      <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-all p-3 text-xs">{JSON.stringify(r,null,2)}</pre>
    </details>)}</>}
  </section>;
}
