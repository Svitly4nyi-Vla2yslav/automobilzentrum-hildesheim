import {test} from 'node:test';
import assert from 'node:assert/strict';
import {vehicleSaveIssue, toggleEquipment, editorPrimaryAction} from '../src/vehicleEditorLogic.ts';
const draft={make:'Audi',model:'A4 Avant',year:2021,mileage:65000,power:150,fuel:'Diesel',transmission:'Automatik',body:'Kombi',price:19900,status:'draft',equipment:'ABS\nESP / ESC',demo:false};
test('draft publication does not require confirmation or equipment',()=>{
  const desired=editorPrimaryAction(draft,draft,false);
  assert.deepEqual(desired,{status:'available',label:'Fahrzeug veröffentlichen'});
  assert.equal(vehicleSaveIssue({...draft,status:desired.status}),null);
  assert.equal(vehicleSaveIssue({...draft,status:'available',equipment:''}),null);
  assert.equal(vehicleSaveIssue({...draft,status:'available',equipment:undefined}),null);
});
test('clicking the equipment name toggles exactly that feature',()=>{
  assert.equal(toggleEquipment(['ABS','ESP / ESC'],'ABS'),'ESP / ESC');
  assert.equal(toggleEquipment(['ESP / ESC'],'ABS'),'ESP / ESC\nABS');
});
test('validation still catches missing required data and invalid finance',()=>{
  assert.equal(vehicleSaveIssue({...draft,model:''})?.step,0);
  assert.equal(vehicleSaveIssue({...draft,price:-1})?.step,3);
  assert.equal(vehicleSaveIssue({...draft,financeMode:'finance',financeDownPct:80,financeBalloonPct:30})?.step,3);
  assert.equal(vehicleSaveIssue({...draft,financeMode:'none',financeDownPct:80,financeBalloonPct:30}),null);
});
test('publishing a preview stays a preview; sold and reserved remain explicit',()=>{
  assert.equal(editorPrimaryAction({...draft,demo:true},draft,false).label,'Vorschau veröffentlichen');
  assert.equal(editorPrimaryAction({...draft,status:'sold'},draft,false).status,'sold');
  assert.equal(editorPrimaryAction({...draft,status:'reserved'},draft,false).status,'reserved');
  assert.equal(editorPrimaryAction({...draft,status:'available'},{...draft,status:'available'},false).label,'Änderungen speichern');
});
