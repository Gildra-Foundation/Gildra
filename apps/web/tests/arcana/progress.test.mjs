import test from "node:test";
import assert from "node:assert/strict";
import {editWeek, weekOf, toggleKill, parseJournal, recordChange} from "../../lib/arcana/progress.ts";

const eu={id:"eu--realm--one"};
const now=Date.parse("2026-03-24T11:00Z");
test("regional resets use local wall time including spring clock change",()=>{
  const reset=(id,region)=>new Date(weekOf({id},{region},now).reset).toISOString();
  assert.equal(reset(eu.id,"US"),"2026-03-25T04:00:00.000Z");
  assert.equal(reset("us--realm--one"),"2026-03-24T14:00:00.000Z");
  assert.equal(reset("forever-a","TW"),"2026-03-25T23:00:00.000Z");
  assert.equal(weekOf(eu,{},Date.parse("2026-03-25T04:00Z")).reset,Date.parse("2026-04-01T03:00Z"));
});
test("a new week keeps goals and archives previous marks per hero",()=>{
  let book=editWeek({target:5,pinned:true},weekOf(eu,{},now),{runs:4,vault:true});
  book=toggleKill(book,weekOf(eu,book,now),"raid/boss");
  const week=weekOf(eu,book,now);
  assert.deepEqual(week.kills,["raid/boss"]);
  assert.deepEqual(toggleKill(book,week,"raid/boss").weeks[0].kills,[]);
  assert.equal(weekOf(eu,book,week.reset-1).runs,4);
  const next=weekOf(eu,book,week.reset);
  assert.deepEqual([next.runs,next.vault,next.kills],[0,false,[]]);
  for(let i=0;i<30;i++) book=editWeek(book,weekOf(eu,book,book.weeks[0].reset),{runs:i});
  assert.deepEqual([book.target,book.pinned,book.weeks.length],[5,true,26]);
});
test("unchanged snapshots survive JSON key reordering without duplicates",()=>{
  const stats={ilvl:213,level:90,gear:[1,2],build:1,rating:100};
  let history=recordChange([],stats,now);
  assert.equal(recordChange(history,{...stats,gear:[1,2]},now+1),history);
  for(let i=0;i<30;i++) history=recordChange(history,{...stats,gear:[i,2]},now+i+2);
  assert.equal(history.length,24);
  assert.deepEqual(history[0].gear,[29,2]);
  const data={[eu.id]:{history},"forever-ff":{target:1}};
  assert.deepEqual(parseJournal(JSON.parse(JSON.stringify(data))),data);
  assert.throws(()=>parseJournal({[eu.id]:{history:[{at:0}]}}));
  assert.throws(()=>parseJournal({"forever-a":{region:"other"}}));
});
