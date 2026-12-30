import {useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {X} from '@phosphor-icons/react';
import {readConsent,saveConsent,type ConsentChoice} from './cookiePreference';
import './cookieConsent.css';

export default function CookieConsent({settingsOpen,setSettingsOpen}:{
  settingsOpen:boolean;setSettingsOpen:(open:boolean)=>void
}) {
  const [choice,setChoice]=useState<ConsentChoice|null>(()=>readConsent());
  const [ready,setReady]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const bar=useRef<HTMLElement>(null);
  const showBar=ready&&!choice;
  useEffect(()=>{
    const timer=window.setTimeout(()=>setReady(true),4000);
    return ()=>window.clearTimeout(timer);
  },[]);
  useEffect(()=>{
    const element=dialog.current;
    if(settingsOpen&&element&&!element.open)element.showModal();
    else if(!settingsOpen&&element?.open)element.close();
  },[settingsOpen]);
  useEffect(()=>{
    if(!showBar||!bar.current)return;
    const element=bar.current;
    const resize=()=>document.documentElement.style.setProperty('--cookie-bar-height',element.offsetHeight+'px');
    resize();
    const observer=new ResizeObserver(resize);
    observer.observe(element);
    return ()=>{
      observer.disconnect();
      document.documentElement.style.removeProperty('--cookie-bar-height');
    };
  },[showBar]);
  function choose(next:ConsentChoice) {
    saveConsent(next);
    setChoice(next);
    setSettingsOpen(false);
  }
  return <>
    {showBar&&<aside ref={bar} className="cookie-bar" aria-label="Cookie-Einstellungen">
      <p>Wir verwenden notwendige Speicherungen für den Betrieb. <Link to="/datenschutz">Datenschutz</Link></p>
      <div className="cookie-actions">
        <button type="button" className="cookie-choice" onClick={()=>choose('necessary')}>Nur notwendige</button>
        <button type="button" className="cookie-choice" onClick={()=>choose('all')}>Alle akzeptieren</button>
        <button type="button" className="cookie-settings-button" onClick={()=>setSettingsOpen(true)}>Einstellungen</button>
      </div>
    </aside>}
    <dialog ref={dialog} className="cookie-dialog" aria-labelledby="cookie-title" onClose={()=>setSettingsOpen(false)}>
      <div className="cookie-dialog-heading">
        <h2 id="cookie-title">Cookie-Einstellungen</h2>
        <button type="button" className="cookie-close" aria-label="Einstellungen schließen" onClick={()=>setSettingsOpen(false)}><X size={23}/></button>
      </div>
      <p>Sie entscheiden, welche optionalen Dienste Sie zulassen. Derzeit sind weder Analyse- noch Marketingdienste eingebunden. Ihre Auswahl können Sie jederzeit im Footer ändern.</p>
      <div className="cookie-category"><div><h3>Unbedingt erforderlich</h3><p>Website-Funktionen, Sicherheit, Anmeldung und Ihre Cookie-Auswahl.</p></div><strong>Immer aktiv</strong></div>
      <div className="cookie-category"><div><h3>Statistik</h3><p>Keine Analysedienste eingebunden.</p></div><span>Nicht aktiv</span></div>
      <div className="cookie-category"><div><h3>Marketing</h3><p>Keine Werbe- oder Trackingdienste eingebunden.</p></div><span>Nicht aktiv</span></div>
      <p className="cookie-current" aria-live="polite">{choice==='all'?'Gespeichert: Alle akzeptiert.':choice==='necessary'?'Gespeichert: Nur notwendige.':'Noch keine Auswahl gespeichert.'} <Link to="/datenschutz" onClick={()=>setSettingsOpen(false)}>Datenschutz</Link></p>
      <div className="cookie-actions">
        <button type="button" className="cookie-choice" onClick={()=>choose('necessary')}>Nur notwendige</button>
        <button type="button" className="cookie-choice" onClick={()=>choose('all')}>Alle akzeptieren</button>
      </div>
    </dialog>
  </>;
}
