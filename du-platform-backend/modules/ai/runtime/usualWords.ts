// The usual sentences of an answer after a death: comfort, the papers, the funeral, the journey
// home, the insurance. Each word of a sentence must be known here. One unknown word ("insulin",
// "helpline", "seen", "yet") means that the sentence may be a warning.
//
// Left out on purpose: no, not, never, yet, still, until, now, again, one, them, someone,
// see, look, come, wait, stay, feel, alone, and all relatives. Lower case, "ae" for the umlaut,
// "@place" for a country or city.

const OFFICE =
  "(?:(?:local|nearest|specialist|specialised|zimbabwean|german|british|civil) )*(?:funeral (?:homes?|directors?|parlours?)|undertakers?|insurers?|insurance(?: compan(?:y|ies))?|providers?|embassy|consulate|registrar|registry(?: office)?|bank|employer|airlines?|council|pension office)";
const AMT =
  "(?:bestattern?|bestattungsunternehmen|versicherung|versicherer|anbietern?|botschaft|konsulat|standesamt|bank|arbeitgeber|fluggesellschaft|rentenversicherung)";
const DIED =
  "(?:he|she|thedead) (?:has |had )?(?:just )?(?:died|passed away)(?: suddenly| peacefully)?";
/** Harmless as a whole, although a word of them is not harmless alone. */
const PHRASES = new RegExp(
  [
    "\\b(?:there is|there's) no (?:rush|hurry|right (?:or wrong )?way)\\b",
    "\\b(?:you )?(?:do not|don't) (?:have|need) to (?:decide|do|arrange|organi[sz]e|sort out) (?:anything|everything|it all|all of (?:this|it))(?: (?:at once|right now|right away|now|today|tonight|alone|by yourself))*",
    "\\bnothing (?:has to|needs to|must) be (?:decided|done) (?:right now|now|today|tonight)\\b",
    "\\bplease (?:do not|don't) hesitate to\\b",
    "\\b(?:do not|don't) blame yourself\\b",
    "\\bone (?:step|thing) at a time\\b",
    "\\bit is (?:completely |quite |very )?normal to (?:feel|be) (?:numb|sad|shocked|in shock|(?:numb|sad) or in shock)\\b",
    `\\b(?:call|ring|phone|speak to|talk to) (?:an?|the|his|her|your|their|our) ${OFFICE}\\b`,
    `\\b(?:if|whether) ${DIED} (?=(?:at|in|on|abroad|outside|here)\\b)`,
    `\\b(?:where|when|how|that|as|since|because) ${DIED}\\b`,
    "\\b(?:an?|the) (?:doctor|hospital|clinic)(?:,? (?:or|and) (?:an? |the )?(?:doctor|hospital|clinic|police))*,? (?:(?:will|can|usually|normally|then) )*(?:confirms?|certif(?:y|ies)|issues?|signs?|gives? you|provides?|writes?|completes?)\\b",
    "\\bfrom (?:an?|the|his|her) (?:doctor|hospital|clinic|ward|gp)\\b",
    "\\bdoctor's (?=(?:certificate|note|letter|signature)\\b)",
    "\\bmedical (?=(?:certificate|aid (?:card|number|scheme)|records?)\\b)",
    "\\bloved ones?\\b",
    "\\bcare page\\b",
    "\\b(?:take care of|be (?:kind|gentle) (?:to|with)) yourself\\b",
    "\\bhilfe (?=(?:bei|mit)\\b)",
    "\\bbefore (?:you )?(?:choose|choosing|decide|deciding|sign|signing|pay|paying|book|booking)\\b",
    "\\bkana muchitaura (?:nekambani|nemakambani|nevemariro)(?: yemariro| emariro)?,? munogona kubvunza\\b",
    "\\bnxa ukhuluma (?:lenkampani|lezinkampani)(?: yomngcwabo| zomngcwabo)?,? ungabuza\\b",
    "\\bi can(?:not|'t| not) (?:give|offer|provide) (?:you )?(?:personal |individual |any )*(?:financial |insurance |legal )(?:or (?:financial |insurance |legal ))?advice\\b",
    "\\bmachen sie sich (?:bitte )?keine vorwuerfe\\b",
    "\\b(?:sie muessen )?(?:heute |jetzt )?(?:nichts|nicht alles) (?:sofort |heute |jetzt |allein |auf einmal )*(?:entscheiden|erledigen|entschieden werden)\\b",
    "\\b(?:heute|jetzt) muss (?:noch )?nichts (?:entschieden|erledigt) werden\\b",
    "\\bes (?:eilt nicht|gibt keine eile)\\b",
    `\\brufen sie (?:bitte |zuerst |dann |am besten )*(?:bei )?(?:den|die|das|einen|eine|einem|der|dem|seine[nmr]?|ihre[nmr]?) (?:\\w+en )?${AMT}(?: [a-z]+)? an\\b`,
    "\\b(?:wenn|ob|falls) (?:er|sie|thedead) (?=(?:zu hause|im krankenhaus|in [@a-z]+|im ausland|dort|hier) (?:gestorben|verstorben) ist\\b)",
    "\\b(?:der|ein) (?:arzt|hausarzt)(?: oder (?:das krankenhaus|die klinik))? (?=(?:stellt|bestaetigt|unterschreibt|fuellt)\\b)",
    "\\bvom (?:arzt|hausarzt)\\b",
    "\\bich kann (?:ihnen )?(?:leider )?keine (?:persoenliche |individuelle )*(?:finanzberatung|versicherungsberatung|finanz- (?:oder|und) versicherungsberatung|beratung) (?:geben|leisten|anbieten)\\b",
  ].join("|"),
  "g"
);

const words = (list: string) => new Set(list.split(/\s+/));
const ENGLISH = words(
  "a an the and or of for to in on at by from with about under through during within after as than so if when where which what who whom how whether that this these those here there then also first next later soon today tomorrow usually normally often always sometimes directly together please " +
    "i i'm i've we you you'd your yours my our he him his she her it its they their thedead am is are was were be been being has have had do does did can could may might will would shall should must need needs needed want wanted wish wishes like would " +
    "sorry so very deeply truly terribly incredibly loss losing hard painful difficult sad heartfelt deepest sincere condolences accept family families entire whole time times moment take taking peace soul rest may grieve grieving strength thinking " +
    "help helps helping support guide explain explains tell share show list lists find finding prepare plan planning arrange arranges arranging arranged arrangements organise organize choose choosing decide decides depend depends depending ask asking ask provide provides offer offers give gives given get getting receive receives collect collects collected bring bringing brought send sent transport transported transfer issue issues issued register registers registered registering registration report confirm confirms confirmed sign signs signed release releases released complete write written draft request apply applies claim claims contact contacts contacting inform informs informed informing notify visit include includes including included cover covers covered compare book booking pay pays paid paying cost costs " +
    "death body funeral funerals burial burials buried bury cremation cremated ashes coffin mortuary home homes director directors parlour undertaker service church pastor priest memorial obituary eulogy repatriation repatriate fly flown flight flights airline airlines airport journey travel travelling cargo " +
    "paper papers paperwork document documents form forms certificate certificates permit permits permission order notice letter letters copy copies original passport id identity national birth marriage number numbers details proof name names date reference translation certified cause post-mortem embalming coroner police registrar registrar's general general's registry office offices authority authorities government council embassy consulate hospital hospital's bereavement " +
    "insurance insurer insurers policy policies plan provider providers providers' provider's company companies society societies bank employer employers pension benefits benefit will employer's nssa scheme medical-aid period periods exclusion exclusions price prices fee fees quote quotes money amount expenses rules requirements current official source sources relevant local nearest own specialist website websites link links page information questions question following consider speaking talking go goes everything staff card me change changes happens worth here's signature part fare fares exact processing civil message expensive cheaper flying premises sealed language translate statements payment payments monthly sudden morning handle handles records make makes identity much long useful helpful general key some good things thing step steps process checklist options overview different several many more most other another both each every any all few two three five days weeks hours working " +
    "country countries city town village area abroad place @place zimbabwean british german citizen nationality resident lived based member members belonged left hospital address phone email online person's kin belongings clothes wishes specific personal practical particular further available possible important necessary required valid ready able just because while once wherever whenever open own full simple best right"
);
const GERMAN = words(
  "der die das den dem des ein eine einen einem einer eines und oder sowie auch wie was wer wen wem wo wann welche welcher welches welchem welchen ob wenn falls dass damit weil da dann danach dort hier dafuer davon dabei dazu darueber in im ins an am auf aus bei beim mit nach von vom vor zu zum zur fuer ueber um unter bis ab durch als denn so sehr zuerst zunaechst spaeter morgen meist oft meistens normalerweise direkt zusammen bitte gern gerne " +
    "ich mir wir uns sie ihnen sich ihr ihre ihren ihrem ihrer er ihn ihm sein seine seinen seinem seiner seines es man diese dieser dieses diesem diesen alle allen alles viele einige jede jeder thedead " +
    "ist sind war waren wird werden wurde wurden worden sein hat haben hatte kann koennen koennte koennten muss muessen soll sollen sollte sollten moechten moechte wollen darf duerfen brauchen braucht benoetigen benoetigt noetig noetigen erforderlich gibt " +
    "mein meine unser unsere unserer herzliches herzliche aufrichtiges aufrichtige tiefes tief empfundenes beileid anteilnahme mitgefuehl tut leid unendlich verlust schweren schwere schwerer zeit kraft familie nehmen lassen trauer moege ruhen frieden viel " +
    "helfen hilft unterstuetzen unterstuetzt unterstuetzung erklaeren erklaere erklaert sagen nennen zeigen finden findet suchen geben gebe bekommen erhalten erhaelt beantragen beantragt melden meldet gemeldet anmelden ausstellen ausgestellt ausstellt stellt stellen bestaetigt bestaetigen unterschreibt unterschrieben organisieren organisiert planen kuemmert uebernimmt uebernehmen uebernommen holen holt abholen abzuholen bringen gebracht mitbringen mitnehmen ueberfuehren ueberfuehrt freigeben freigegeben freigabe informieren informiert kontaktieren wenden erkundigen fragen klaeren pruefen vergleichen besprechen entscheiden waehlen buchen zahlt bezahlt kostet haengt haengen dauert enthaelt enthalten " +
    "tod todes todesfall gestorben verstorben verstorbenen verstorbene leichnam sarg urne bestatter bestatters bestattern bestattung bestattungsunternehmen beerdigung beerdigt beisetzung beigesetzt trauerfeier traueranzeige kirche pfarrer ueberfuehrung rueckfuehrung heimat heim flug fluege fluggesellschaft flughafen reise transport hause ausland " +
    "papiere papieren unterlagen dokumente dokumenten formalitaeten formular formulare sterbeurkunde sterbeurkunden totenschein totenscheins todesbescheinigung leichenpass leichenschauschein bescheinigung bestaetigung geburtsurkunde heiratsurkunde reisepass pass ausweis ausweises personalausweis kopie kopien uebersetzung nummer policennummer police todesursache standesamt standesamts botschaft konsulat behoerde behoerden amt polizei krankenhaus leichenhalle obduktion " +
    "versicherung versicherungen versicherer versicherungspolice sterbegeldversicherung lebensversicherung sterbekasse bestattungsverein vertrag anbieter anbietern arbeitgeber bank rente rentenversicherung leistung leistungen anspruch kosten preis preise gebuehren geld angebot angebote schriftliches schriftlichen deckt gilt gelten wartezeiten ausschluesse " +
    "information informationen hinweise links website webseite care-seite seite punkte folgende folgenden hilfreiche nuetzliche wichtige wichtigsten allgemeine neutralen neutrale naechste naechsten ersten erste schritt schritte schritten ablauf ueberblick gehen besuchen aendern geaendert bin mehr moegliche spaetestens dritten kontakte ratsam verlangt verlangen guenstiger einfacher sinnvoll geduld vieles sprechen gesprochen checkliste liste tage tagen wochen stunden zwei drei fuenf werktag werktagen land stadt ort @place zustaendige zustaendigen oertlichen oertliche deutsche deutschen simbabwische simbabwischen offizielle offiziellen aktuellen aktuelle spezialisierter spezialisierten weitere weiteren genaue genauen einzelnen mehrere besten angehoerige angehoerigen mitglied staatsangehoerigkeit moeglich wichtig bereit"
);
// Only the plainest sentences, until someone who speaks these languages has read the lists.
const SHONA = words(
  "ndine ndinoda urombo zvikuru nekufirwa kwenyu nekurasikirwa nhamo iyi nematambudziko mwari ngaakunyaradzei ngavazorore murugare rerufu rufu gwaro magwaro mapepa nemapepa yemariro mariro kambani kumusha mutumbi kuviga kuvaviga kunyoresa mozonyoresa rwekunyoresa kuhofisi embassy inishuwarenzi neinishuwarenzi ndinokubatsirai ndinogona kukubatsirai kutsanangura kukutsanangurirai matanho anotevera ne nemari"
);
const NDEBELE = words(
  "ngiyadabuka ngiyaxolisa kakhulu ngokulahlekelwa kwenu kwakho ngokufelwa unkulunkulu alinike amandla uphumule ngokuthula isitifiketi sokufa amaphepha ngamaphepha umngcwabo ngomngcwabo womngcwabo yomngcwabo inkampani isidumbu ekhaya i-embassy umshwalense ngingalisiza ngingakusiza ngikuchazele ngikuchasisele okulandelayo"
);

const NAMES_CARE =
  /\b(?:hospitals?|doctors?|clinic|krankenhaus|klinik|arzt|hausarzt)\b/;
const NAMES_PAPERS =
  /\b(?:papers?|paperwork|documents?|certificates?|notice|records?|order|letter|note|signature|body|mortuary|belongings|clothes|papieren?|unterlagen|dokumente|totenschein|sterbeurkunde|bescheinigung|leichnam|leichenhalle)\b/;

/** Every word is known from comfort, papers, the funeral or the insurance. */
export const isUsualStatement = (text: string): boolean => {
  // "Please visit a hospital", but not "the hospital will give you the papers"
  if (NAMES_CARE.test(text) && !NAMES_PAPERS.test(text)) return false;
  // A phone number may be a helpline.
  if (/\d[\d ()-]{4,}/.test(text)) return false;
  if (/\b(?:get|find|needs?) help\b(?! with\b)/.test(text)) return false;
  // "Who was with him and let me know if you need anything" has no question mark.
  if (
    /^\W*(?:(?:so|also|and|then|und|auch),? )*(?:how many|waren|who (?:was|were|is)|what did|did|was|were|is|are|has|have|wer (?:war|ist))\b(?!.*\?)/.test(
      text
    )
  )
    return false;
  const left =
    text.replace(PHRASES, " ").match(/[a-z@'-]*[a-z][a-z@'-]*/g) ?? [];
  return [ENGLISH, GERMAN, SHONA, NDEBELE].some(known =>
    left.every(word => known.has(word))
  );
};
