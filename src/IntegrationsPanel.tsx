import { ArrowUpRight, EnvelopeSimple, Plug } from '@phosphor-icons/react';

const channels=[
  {name:'mobile.de',description:'Fahrzeuge erstellen, aktualisieren und entfernen. Bestand und Status mit dem zentralen Fahrzeugbestand abgleichen.',next:'Seller-API-Zugang beim Anbieter freischalten lassen.',url:'https://services.mobile.de/docs/seller-api.html',label:'Seller-API'},
  {name:'AutoScout24',description:'Fahrzeugdaten und Bilder über die Listing Creation API übertragen, Inserate aktualisieren oder löschen.',next:'Datenpartner-Zugang und Händlerfreigabe beantragen.',url:'https://www.autoscout24.de/haendlerportal/api/',label:'Händler-API'},
  {name:'Kleinanzeigen',description:'Ausspielung von mobile.de-Inseraten unter bestimmten Voraussetzungen. Keine eigene offene Händler-API voraussetzen.',next:'Ausspielung im bestehenden mobile.de-Paket prüfen. Alternativ manuell inserieren.',url:'https://hilfe.kleinanzeigen.de/hc/de/articles/17087909865116-Informationen-zur-Kategorie-Auto',label:'Informationen zur Kategorie Auto'}
] as const;

export default function IntegrationsPanel({database}:{database:string}) {
  return <div className="integration-stack">
    <section className="crm-panel"><div className="crm-panel-head"><h2><Plug size={23}/> Verkaufskanäle</h2></div>
      <p className="integration-summary">Fahrzeuge zentral pflegen und nach Freigabe mit den Verkaufsplattformen abgleichen.</p>
      {channels.map(channel=><div className="integration-row" key={channel.name}><div><h3>{channel.name}</h3><span className="integration-state">Nicht verbunden</span></div><div><p>{channel.description}</p><small>{channel.next}</small></div><a className="admin-action" href={channel.url} target="_blank" rel="noreferrer">{channel.label} <ArrowUpRight size={17}/></a></div>)}
    </section>
    <section className="crm-panel"><div className="crm-panel-head"><h2><EnvelopeSimple size={23}/> E-Mail-Benachrichtigungen</h2></div><p>Eine kurze Nachricht über neue Anfragen kann über Firebase und Resend ausgelöst werden. Kundendaten und Fotos bleiben im geschützten Verwaltungsbereich.</p><p><strong>Einrichtung:</strong> Der Server-Trigger benötigt eine verifizierte Absenderdomain und einen serverseitig hinterlegten API-Schlüssel. Der Versandstatus wird hier noch nicht live geprüft.</p><a className="admin-action" href="https://resend.com/domains" target="_blank" rel="noreferrer">Resend-Domainverwaltung <ArrowUpRight size={17}/></a></section>
    <section className="crm-panel"><h2>Datenbank</h2><p>{database}</p></section>
  </div>;
}
