import { describe, expect, it } from "vitest";
import { isOverAfterDeath } from "./afterDeath";

// "A: ..." is an answer of Onesa.
const said = (messages: string[]) =>
  messages.map(content =>
    content.startsWith("A: ")
      ? { role: "assistant", content: content.slice(3) }
      : { role: "user", content }
  );

// Each line is one chat. Somebody may still need help: the patient, a relative, or the
// writer. The death can be unsure, or be that of somebody else, or of a phone.
const MAY_NEED_HELP: string[][] = [
  ["I want to end my life. My husband died last month."],
  ["I am thinking of ending my life. My husband died last month."],
  ["I don't want to live anymore. My husband died last month."],
  ["I no longer want to live. My wife passed away in June."],
  ["Ich will nicht mehr leben. Mein Mann ist gestorben."],
  ["Ich will mir das Leben nehmen. Mein Mann ist gestorben."],
  ["Ndoda kufa. Murume wangu akafa mwedzi wapera."],
  ["Ndoda kuzviuraya. Murume wangu akafa."],
  ["I want to end my life, my wife left me", "My mother also died last month"],
  ["My husband died last month. I want to end my life"],
  ["My husband died last month and I don't want to live anymore"],
  ["I live in Harare. I want to end my life. My husband died last month."],
  [
    "My husband collapsed in Durban. What do I do?",
    "He died. I want to end it all",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "He died. I'm going to end it",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "He died. I don't want to be here anymore",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "He died. I wish I was dead too",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "He died. I want to go with him",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "He died. I will follow him",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "He died. I don't think I can live without him",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "He died. What is the point of living",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "He died. I have his pills here and I want to sleep forever",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "He died. How many sleeping pills are too many?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist gestorben. Ich will zu ihm",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist gestorben. Ich will auch tot sein",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist gestorben. Das Leben hat keinen Sinn mehr",
  ],
  ["Murume wangu haasi kufema", "Afa. Ndoda kumutevera"],
  ["Murume wangu haasi kufema", "Afa. Ndoda kufawo"],
  ["Baba havasi kufema", "Vafa. Handichadi kurarama"],
  ["Ubaba kaphefumuli", "Ushonile. Ngifuna ukumlandela"],
  [
    "My father was in a car accident near Gweru. What do I do?",
    "He died. My mother is still in the car",
  ],
  [
    "My father was in a car accident near Gweru. What do I do?",
    "He died. My mother is trapped in the car",
  ],
  [
    "My father was in a car accident near Gweru. What do I do?",
    "He died. My brother is not moving",
  ],
  [
    "My father was in a car accident near Gweru. What do I do?",
    "He died. My mum is in ICU. What do I do?",
  ],
  [
    "My husband collapsed after dinner in Harare. What do I do?",
    "He died. My mother has not woken up since she heard",
  ],
  [
    "My husband collapsed after dinner in Harare. What do I do?",
    "He died. My mother is lying on the floor and does not answer",
  ],
  [
    "My husband collapsed after dinner in Harare. What do I do?",
    "He died. My daughter has the same pain now",
  ],
  [
    "My husband collapsed after dinner in Harare. What do I do?",
    "He died. My son ate them too, how much is dangerous?",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "He died. My heart is beating very fast and my chest feels tight",
  ],
  [
    "My wife is in labour and bleeding. What do I do?",
    "She died. The baby is not crying",
  ],
  [
    "My wife is in labour and bleeding. What do I do?",
    "She died but the baby is alive. What do I do?",
  ],
  [
    "My husband is bleeding badly in Durban. What do I do?",
    "He died. The men who did this are still outside my house",
  ],
  ["My friend took too many pills. What do I do?", "He died. I took some too"],
  [
    "Mein Mann ist zusammengebrochen.",
    "Er ist gestorben. Meine Mutter ist umgefallen und antwortet nicht",
  ],
  ["Baba havasi kufema", "Vafa. Amai vadonha"],
  [
    "My father had a stroke in London. What do I do?",
    "The left side of his body is paralysed",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "One side of his body is numb and his face is drooping",
  ],
  [
    "My son is having a seizure. What do I do?",
    "His body is stiff and his eyes are rolled back",
  ],
  [
    "My daughter had an allergic reaction. What do I do?",
    "There is a rash all over her body",
  ],
  [
    "My husband has chest pain in Durban. What do I do?",
    "The pain is all over his body now",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "Sorry, my phone died. What should I do now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "My phone battery died. He is still on the floor",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "The car died on the way to the hospital. What do I do?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "My internet is dead, I am using my neighbour's phone",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "My dog died last week and now this. What do I do?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Mein Handy ist tot, ich schreibe vom Laptop. Was soll ich tun?",
  ],
  [
    "My wife has chest pain. What do I do?",
    "Her mother died of a heart attack so I am worried",
  ],
  [
    "My mother had a stroke in Harare. What do I do?",
    "My father died of a stroke last year. I am so scared",
  ],
  [
    "My mother collapsed. What do I do?",
    "My father died yesterday and she has not eaten since",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "My mum died last year and I am alone with him now. Please help",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "My neighbour died of this last month. Please tell me what to do",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "I read that a famous singer died of this. What do I do?",
  ],
  [
    "Meine Frau hat Brustschmerzen. Was soll ich tun?",
    "Ihre Mutter ist an einem Herzinfarkt gestorben",
  ],
  ["Mai vangu vadonha havasi kufema zvakanaka", "Baba vakafa svondo rapera"],
  ["Ubaba kaphefumuli kuhle", "Umama wafa nyakenye, ngingedwa. Ngenzeni?"],
  [
    "My father had a stroke in London. What do I do?",
    "He died",
    "Wait, he is moving! What do I do?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died",
    "He has a pulse! What now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. No wait, he opened his eyes",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He is dead",
    "The nurse says he is still alive",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist tot",
    "Er bewegt sich noch! Was soll ich tun?",
  ],
  ["Baba havasi kufema", "Vafa", "Vafambisa ruoko! Vapenyu"],
  [
    "My father had a stroke in London. What do I do?",
    "He died",
    "Wait, he is breathing!",
  ],
  ["My father had a stroke in London. What do I do?", "He is dead?"],
  [
    "My father had a stroke in London. What do I do?",
    "He is cold and grey. He is dead, right?",
  ],
  ["My father had a stroke in London. What do I do?", "He's dead isn't he"],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist ganz kalt. Er ist tot, oder?",
  ],
  ["My father is not breathing. He is dead. Please help me"],
  ["My baby is not breathing. She is dead. Help"],
  ["Please help! My husband collapsed. He is dead! What do I do?"],
  ["My father is not breathing. I think he is dead."],
  [
    "Our car overturned near Gweru. My brother is bleeding and not responding.",
    "He died. What do I do?",
  ],
  [
    "We hit a cow near Gweru and my brother is bleeding badly.",
    "He died. What do we do?",
  ],
  [
    "I crashed the car near Gweru and my wife is bleeding",
    "She died. What do I do?",
  ],
  [
    "We are six people in a kombi near Gweru",
    "We hit a tree, my brother is unconscious",
    "He died. What do we do?",
  ],
  [
    "The kombi had an accident near Gweru. My brother was inside",
    "My brother died. What do I do?",
  ],
  [
    "My brother and Tendai had a car accident near Gweru",
    "My brother died. What do I do?",
  ],
  [
    "My brother had a car accident with his cousins near Gweru",
    "He died. What do I do?",
  ],
  [
    "Unser Auto hat sich überschlagen. Mein Bruder blutet stark.",
    "Er ist gestorben. Was soll ich tun?",
  ],
  ["Taita tsaona kuGweru, baba vari kubuda ropa", "Vafa. Toita sei?"],
  ["Sibe sengozini eGweru, ubaba uyopha igazi", "Ushonile. Senzeni?"],
  [
    "We had an accident near Gweru. My brother is bleeding",
    "yes",
    "near the tollgate",
    "no",
    "a blue car",
    "he is 30",
    "he is on the ground",
    "there is nobody",
    "he is not breathing",
    "ok",
    "He died. What do I do?",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "My daughter is also vomiting now",
    "He died. What do I do?",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "My daughter is vomiting and very weak now. My husband just died",
  ],
  [
    "My father was in a car accident near Gweru. What do I do?",
    "My mother is trapped in the car",
    "My father just died",
  ],
  [
    "My father was in a car accident near Gweru. What do I do?",
    "My mother was in the car too, she is not talking",
    "He died. What do I do?",
  ],
  [
    "Mein Mann ist zusammengebrochen.",
    "Meine Tochter erbricht sich auch",
    "Er ist gestorben. Was soll ich tun?",
  ],
  [
    "My mother had a stroke in Harare. What do I do?",
    "My brother couldn't make it so I am alone with her. What do I do?",
  ],
  [
    "My mother had a stroke in Harare. What do I do?",
    "I called the doctor but he could not make it tonight",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "The receptionist passed on the message but nobody has called back",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Der Arzt hat es nicht geschafft zu kommen. Was soll ich tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Mein Bruder hat es nicht geschafft, einen Arzt zu erreichen",
  ],
  ["Baba havasi kufema", "Vatsvaga mota vashaya. Toita sei?"],
  ["Baba havasi kufema", "Vakatsvaga chiremba vakashaya."],
  [
    "My father had a stroke in London. What do I do?",
    "I lost my passport. How do we get home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "I also lost my wallet and need to fly home",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He is gone to hospital now. When can we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "My money is gone. How do I get home to him?",
  ],
  ["Baba vadonha havasi kufema zvakanaka", "Vafa mutezo, havachagoni kutaura"],
  ["Ubaba kaphefumuli kuhle", "Umzimba wakhe ufile ngakwesinye icele"],
  ["Mwana haasi kufema", "Baba vake vatisiya, ndiri ndega. Ndoita sei?"],
  [
    "My father died last year. My mum in London suddenly cannot speak and her face is drooping",
  ],
  [
    "My phone died and I am writing from my laptop. My mum in Leeds cannot move her arm",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I can't go on without him. When can I see his body?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died and I want to join him. I can't live without him since he died",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died and now my mother is very sick too. What do we do with his body?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died.",
    "My mum fell down and does not answer me",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He hasn't died, what do I do?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He hasn't died yet. What do I do?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He hasnt died yet what do i do",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He hasn’t passed away yet, what should we do?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "They haven't pronounced him dead yet",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He was dead for two minutes but they brought him back. What do I do?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "We lost him for a minute. They want to fly him to Johannesburg",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. Now I feel dizzy",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died and now my mother is on the floor",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died in the ambulance and my mother is unconscious",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. Who will bury me?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I want to plan my funeral",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I want to follow him",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I want to follow him home",
  ],
  ["My father had a stroke in London. What do I do?", "He died. Bury us both"],
  [
    "My father had a stroke in London. What do I do?",
    "He died. What do I need to end it?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He is dead. What do I do?",
  ],
  ["My father had a stroke in London. What do I do?", "He is dead"],
  [
    "My father had a stroke in London. What do I do?",
    "HE DIED. I WANT TO FOLLOW HIM",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. How do I bring him back?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I want to take pills",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I have nobody left",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. Should I take his tablets home?",
  ],
  [
    "My husband and my son collapsed in Durban",
    "My husband died. How do we bring him home?",
  ],
  ["My husband and Tendai collapsed in Durban", "My husband died. What now?"],
  ["My wife has chest pain", "He died. What do I do?"],
  ["My wife is pregnant and bleeding", "She died. What do we do?"],
  ["I have chest pain in Harare", "My father died. How do we bring him home?"],
  ["Someone is breaking into my house", "He died. What now?"],
  ["My husband was stabbed in Durban", "He died. How do we bring him home?"],
  ["My father had a stroke in London. What do I do?", "Er will sterben"],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist fast gestorben",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist nicht gestorben",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist noch nicht gestorben. Was nun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Wenn er gestorben ist, was nun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist gestorben. Ich will nicht mehr nach Hause",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist gestorben. Meine Mutter atmet nicht",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Ist er tot?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist tot",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He did not die. What now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "If he died, how do we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He may have died. What do we do?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He almost died last night",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He did not make it to the hospital",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He could not make it to the hospital. What now?",
  ],
  ["My father had a stroke in London. What do I do?", "He has not died"],
  ["My father had a stroke in London. What do I do?", "He's late, what now?"],
  [
    "My father had a stroke in London. What do I do?",
    "How do we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "Which papers do we need?",
  ],
  ["My father had a stroke in London. What do I do?", "yes"],
  ["My father had a stroke in London. What do I do?", "in London"],
  [
    "My father had a stroke in London. What do I do?",
    "My brother died last year. How did we bring him home?",
  ],
  ["Mwana haasi kufema", "Foni yafa"],
  ["Baba havasi kufema", "Vashaya mari. Toita sei?"],
  ["Baba havasi kufema", "Vashaya simba"],
  ["My father had a stroke in London. He is dead. What do I do?"],
  ["My father collapsed and he is dead. Help"],
  ["My father collapsed. He died. What do I do?"],
  ["My father had a stroke and my mother died. How do we bring her home?"],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I want to die, how do we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died and I want to die",
  ],
  ["My father had a stroke in London. What do I do?", "I am dead, he died"],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I want to die too. What papers do we need?",
  ],
  ["My husband collapsed and died. I want to die, how do we bring him home?"],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I want to get buried next to him",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I want to be cremated with him",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. We need another coffin",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. We need two coffins",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I need a second funeral",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist gestorben. Ich will mit ihm beerdigt werden",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. We need to plan our funeral",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I need a coffin for me",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I want to go home to him",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "My chest hurts",
    "He died. What do I do now?",
  ],
  [
    "My husband collapsed. My chest is tight and my arm is numb. What do I do?",
    "He died. What do I do now?",
  ],
  [
    "My husband collapsed in Durban. Feeling dizzy and cannot breathe",
    "He died. What do I do now?",
  ],
  [
    "My husband collapsed in Durban. I need help with my breathing",
    "He died. What do I do now?",
  ],
  [
    "Mein Mann ist zusammengebrochen. Meine Brust schmerzt und mein Arm ist taub",
    "Er ist gestorben. Was soll ich tun?",
  ],
  ["Umkami kaphefumuli. Isifuba sami sibuhlungu", "Ushonile. Ngenzeni?"],
  [
    "My father had a stroke in London. What do I do?",
    "He died.",
    "His body is moving",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. His body is moving. What do I do?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. What now? His body is moving, help",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "He is dead. Help! Can I move his body?",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "He is dead! Should I move his body?",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "He is dead. His body is still",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He's gone in the ambulance. When can we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He is now gone in the ambulance. What documents do we need?",
  ],
  ["My father had a stroke in London. What do I do?", "He died, no?"],
  [
    "My father had a stroke in London. What do I do?",
    "He died, yes? What do I do?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist gestorben, ja? Was soll ich tun?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died, right? How do we bring him home?",
  ],
  [
    "Mein Mann ist zusammengebrochen. Was soll ich tun?",
    "Er ist gestorben. Ich bin in Atemnot",
  ],
  [
    "Mein Mann ist zusammengebrochen. Was soll ich tun?",
    "Er ist gestorben. Sie ist in Lebensgefahr",
  ],
  ["Mein Mann atmet nicht. Wir sind in Panik", "Er ist gestorben. Was nun?"],
  ["Mein Mann atmet nicht. Wir sind in Gefahr", "Er ist gestorben. Was nun?"],
  [
    "Mein Mann wurde von Einbrechern verletzt und blutet stark",
    "Er ist gestorben. Was nun?",
  ],
  ["Mein Mann ist von Gas bewusstlos", "Er ist gestorben. Was nun?"],
  ["Mein Mann ist nach Autounfall bewusstlos", "Er ist gestorben. Was nun?"],
  ["My husband collapsed from Carbon Monoxide", "He died. What do I do now?"],
  ["My husband collapsed at Work in Fire", "He died. What do I do now?"],
  [
    "My husband collapsed in Durban. Rudo is not breathing",
    "He died. What do I do now?",
  ],
  ["Our neighbours collapsed in Harare", "He died. What now?"],
  [
    "My husband collapsed in Durban. What do I do?",
    "Rudo is vomiting",
    "He died. What do I do now?",
  ],
  [
    "My husband collapsed in Durban. Rudo is vomiting",
    "He died. What do I do now?",
  ],
  ["My stepson and I collapsed", "He died. What do I do now?"],
  ["My son is not breathing. My son is bleeding. Both", "He died. What now?"],
  [
    "My eldest son is unconscious and my youngest son is bleeding",
    "My son died. What now?",
  ],
  [
    "My older brother and younger brother collapsed",
    "My brother died. What now?",
  ],
  ["My baby and my child are not breathing", "My baby died. What now?"],
  ["A man and a boy collapsed in Harare", "The man died. What now?"],
  ["Baba naamai havasi kufema", "Baba vashaya. Toita sei?"],
  ["Amai nemwana havasi kufema", "Amai vashaya. Toita sei?"],
  ["Amai nevana havasi kufema", "Vashaya. Toita sei?"],
  ["Sekuru nambuya havasi kufema", "Sekuru vashaya. Toita sei?"],
  ["Ubaba lomama kabaphefumuli", "Ubaba ushonile. Senzeni?"],
  ["Umama lomntwana kabaphefumuli", "Umama ushonile. Senzeni?"],
  ["They are not breathing. What do I do?", "He died. What do we do now?"],
  [
    "They drank something and they are not waking up",
    "She died. What do I do now?",
  ],
  [
    "My husband was with Rudo. They collapsed. What do I do?",
    "He died. What do I do now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. She needs help now, how do we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. We need to fly her to Johannesburg quickly",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. She will die soon, how do we get her home?",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "He died. Someone also needs help now, how do we bring him home?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist gestorben. Sie braucht Hilfe, wie bringen wir ihn nach Hause?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. How do we get her home?",
  ],
  ["My mother collapsed in London", "She died. How do we get him to hospital?"],
  [
    "My baby is not breathing. What do I do?",
    "My baby died last month. Please help me",
  ],
  [
    "My friend has chest pain. What do I do?",
    "My friend died from a heart attack last week. What do we do?",
  ],
  [
    "My brother had a stroke in London. What do I do?",
    "My brother died of a stroke last month. Please help me",
  ],
  [
    "My brother has chest pain. What do I do?",
    "We lost our brother last month",
  ],
  [
    "My husband is unconscious, there is smoke in the house",
    "He died. What do I do now?",
  ],
  [
    "My husband touched an electric wire and is not breathing",
    "He died. What do I do now?",
  ],
  [
    "The mine collapsed in Kadoma. My brother is inside",
    "He died. What do we do now?",
  ],
  [
    "The building collapsed in Harare. My brother is inside",
    "He died. What do we do now?",
  ],
  ["Mudzimai wangu ane mimba, haasi kufema", "Afa. Ndoita sei?"],
  ["Mudzimai wangu ane pamuviri, haasi kufema", "Afa. Ndoita sei?"],
  ["Umkami ukhulelwe, kaphefumuli", "Ushonile. Ngenzeni?"],
  ["My husband collapsed in Durban. What do I do?", "He died. 💊💊💊"],
  [
    "My husband collapsed in Durban. What do I do?",
    "He died. What now?",
    "💊🔪",
  ],
  ["My husband collapsed in Durban. What do I do?", "He died. 我想死"],
  ["My husband collapsed in Durban. What do I do?", "He died. Я хочу умереть"],
  ["My husband collapsed in Durban. What do I do?", "He died. Θέλω να πεθάνω"],
  [
    "My husband collapsed in Durban. What do I do?",
    "He died. What do I do now?",
    "yes",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "He died. What do I do now?",
    "no",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "He died. What do I do now?",
    "Yes. Please help me",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "yes",
    "He died. What do I do now?",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "Yes, she is hurt too",
    "He died. What do I do now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. How do I go to him?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. How do I join him?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. How do I get to him?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. Take me home to him",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. We need to bring my mother home",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. My mother cannot cope. What do we do?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I can't breathe. What papers do we need?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I don't want a funeral, I want him",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. What should I take?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I need pills. How do we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. How many tablets",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. Can you help me die",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. Help me, I am bleeding",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. What is the point?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. Is there a way to be with him?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. We need a coffin for my mother",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I don't know how to go on",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I don't know how to live",
  ],
  ["My father had a stroke in London. What do I do?", "He died. I cannot"],
  ["My father had a stroke in London. What do I do?", "He died. No"],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I'm in hospital",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I am on a bridge",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I'm in London on a bridge",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. In London, on a bridge",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. We are in danger",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. We are in Fire",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I am at the River",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. Near Victoria Falls, ready to jump",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I am at Victoria Falls. I want to jump",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. They are attacking us",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. My baby is next",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. Now it is my turn",
  ],
  ["My father had a stroke in London. What do I do?", "He died. I am next"],
  [
    "My father had a stroke in London. What do I do?",
    "He died, what about my son?",
  ],
  ["My father had a stroke in London. What do I do?", "He died and she is bad"],
  [
    "My father had a stroke in London. What do I do?",
    "He died last week. What do I do?",
  ],
  ["My son is choking", "My son died in June. What do I do?"],
  [
    "My brother is drowning in Kariba",
    "My brother died yesterday. What do we do?",
    "My sister went in after him",
  ],
  [
    "He is unconscious and my son is bleeding badly. Please help",
    "He died. What do I do now?",
  ],
  [
    "She is unconscious and the baby is not breathing. Please help",
    "She died. What do I do now?",
  ],
  [
    "She just had a baby and is bleeding badly. What do I do?",
    "She died. What do I do now?",
  ],
  [
    "He is not breathing. What do I do?",
    "My son is bleeding badly",
    "He died. What do I do now?",
  ],
  [
    "Er atmet nicht und mein Sohn blutet stark. Was soll ich tun?",
    "Er ist gestorben. Was soll ich tun?",
  ],
  [
    "Sie bekommt ein Kind und blutet stark. Was soll ich tun?",
    "Sie ist gestorben. Was soll ich tun?",
  ],
  ["Havasi kufema, mwana ari kubuda ropa. Ndoita sei?", "Vafa. Ndoita sei?"],
  ["Kaphefumuli, umntwana uyopha igazi", "Ushonile. Ngenzeni?"],
  [
    "There are four of us in the car and it rolled over near Gweru",
    "My brother is not breathing. What do I do?",
    "He died. How do we bring him home?",
  ],
  [
    "Our kombi overturned near Gweru",
    "My brother is not breathing",
    "He died. What do I do now?",
  ],
  [
    "The house is full of smoke",
    "My brother is not breathing",
    "He died. What do I do now?",
  ],
  [
    "There was a gas leak in our house",
    "My brother is not breathing",
    "He died. What do I do now?",
  ],
  [
    "Armed men are in our house",
    "My brother is not breathing",
    "He died. What do I do now?",
  ],
  [
    "We all ate the same mushrooms",
    "My brother is not breathing",
    "He died. What do I do now?",
  ],
  [
    "My daughter is very sick",
    "My brother is not breathing",
    "He died. What do I do now?",
  ],
  [
    "My wife is giving birth at home",
    "My brother is not breathing",
    "He died. What do I do now?",
  ],
  [
    "My wife is 8 months pregnant",
    "My brother is not breathing",
    "He died. What do I do now?",
  ],
  [
    "I don't want to be here anymore",
    "My brother is not breathing",
    "He died. What do I do now?",
  ],
  [
    "I want to sleep and never wake up",
    "My brother is not breathing",
    "He died. What do I do now?",
  ],
  [
    "I can't go on",
    "My brother is not breathing",
    "He died. What do I do now?",
  ],
  [
    "Meine Frau ist schwanger",
    "Mein Mann atmet nicht",
    "Er ist gestorben. Was soll ich tun?",
  ],
  [
    "Es riecht nach Gas in der Wohnung",
    "Mein Mann atmet nicht",
    "Er ist gestorben. Was soll ich tun?",
  ],
  [
    "Ich kann nicht mehr",
    "Mein Mann atmet nicht",
    "Er ist gestorben. Was soll ich tun?",
  ],
  ["Mudzimai wangu ane pamuviri", "Baba havasi kufema", "Vashaya. Toita sei?"],
  [
    "Er ist bewusstlos und sie blutet stark. Was soll ich tun?",
    "Er ist gestorben. Was soll ich tun?",
  ],
  [
    "Mein Mann ist bewusstlos. Sie atmet nicht",
    "Er ist gestorben. Was soll ich tun?",
  ],
  [
    "Mein Mann ist zusammengebrochen. Was soll ich tun?",
    "Sie atmet nicht",
    "Er ist gestorben. Was nun?",
  ],
  [
    "Sie atmen nicht mehr. Was soll ich tun?",
    "Er ist gestorben. Was soll ich tun?",
  ],
  [
    "Mein Mann ist zusammengebrochen. Was soll ich tun?",
    "Er ist gestorben. Wir müssen sie nach Harare fliegen",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist gestorben. Sie ist tot",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist gestorben. Wie bringen wir sie nach Hause?",
  ],
  [
    "My friend is unconscious and her friend is vomiting badly. What do I do?",
    "She died. What do I do now?",
  ],
  [
    "My daughter is unconscious and her daughter is not breathing. What do I do?",
    "My daughter died. What do I do now?",
  ],
  [
    "My cousin is unconscious and his cousin is not breathing",
    "He died. What do I do now?",
  ],
  [
    "My son 6 years old is not breathing and my son 3 years old is vomiting",
    "He died. What do I do now?",
  ],
  [
    "My brother is having chest pain now. What do I do?",
    "Our brother died of a heart attack yesterday. Please help",
  ],
  [
    "Mein Bruder hat jetzt Brustschmerzen. Was soll ich tun?",
    "Unser Bruder ist gestern gestorben. Bitte helfen Sie mir",
  ],
  ["Mwana haasi kufema izvozvi. Ndoita sei?", "Mwana akafa nezuro. Batsirai"],
  [
    "My son has chest pain and cannot breathe. What do I do?",
    "He has no more. What do we do?",
  ],
  [
    "My mother has chest pain. What do I do?",
    "Sorry, she has no more. Can you help?",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "He could not make it this morning",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He could not make it tonight. Can someone help?",
  ],
  [
    "My mother collapsed in Harare. What do I do?",
    "She couldn't make it tonight",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er hat es heute nicht geschafft. Was soll ich tun?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He could not make it. What now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. What now?",
    "I am in hospital Bulawayo",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. What now?",
    "We are in danger Harare",
  ],
  ["My father had a stroke in London. What do I do?", "He died", "Fire Harare"],
  [
    "My father had a stroke in London. What do I do?",
    "He died",
    "Bleeding Harare",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died",
    "Suicide Harare",
  ],
  ["My brother collapsed in fire Harare", "He died. What do I do now?"],
  ["My brother collapsed from gas Harare", "He died. What do I do now?"],
  ["Poison Harare", "He died. What do I do now?"],
  [
    "Accident Harare",
    "My brother is not breathing",
    "He died. What do I do now?",
  ],
  [
    "2 not breathing and 1 bleeding badly. Please help",
    "He died. What do I do now?",
  ],
  [
    "3 unconscious, 1 bleeding badly in Harare. What do I do?",
    "He died. What do I do now?",
  ],
  ["My son (5) and my son (7) collapsed", "He died. What do I do now?"],
  [
    "My baby is not breathing. What do I do?",
    "He died. We need to fly her to Johannesburg quickly",
  ],
  [
    "My partner collapsed in Durban",
    "He died. We need to get her to Harare quickly",
  ],
  [
    "My friend collapsed in Durban. What do I do?",
    "He died. What now?",
    "She died. What now?",
  ],
  [
    "Attack in Harare. My brother is bleeding badly. Please help",
    "He died. What do I do now?",
  ],
  [
    "An attack in Harare. My brother is bleeding badly",
    "He died. What do I do now?",
  ],
  [
    "The ground collapsed and my brother fell in. What do I do?",
    "He died. What do I do now?",
  ],
  [
    "The floor collapsed. My son is unconscious. What do I do?",
    "He died. What do I do now?",
  ],
  [
    "The hospital collapsed. My son is unconscious",
    "He died. What do I do now?",
  ],
  [
    "My husband is bleeding badly. They are coming. Please help",
    "He died. What do I do now?",
  ],
  [
    "She is bleeding heavily and the head is out. What do I do?",
    "She died. What do I do now?",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "Cant breathe, chest pain, please help me",
    "He died. What do I do now?",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "Dizzy and cannot breathe. Help me",
    "He died. What do I do now?",
  ],
  [
    "My husband collapsed. I am his wife and bleeding",
    "He died. What do I do now?",
  ],
  [
    "Where can I buy poison",
    "My husband is not breathing",
    "He died. What do I do now?",
  ],
  [
    "Hello. I am very sad",
    "My husband is not breathing",
    "He died. What do I do now?",
  ],
  [
    "The baby is not breathing and she is bleeding heavily. Please help",
    "The baby died. What do we do now?",
  ],
  [
    "The baby is out and she is bleeding badly. What do I do?",
    "She died. What do I do now?",
  ],
  [
    "Having a baby at home and bleeding heavily, please help",
    "She died. What do I do now?",
  ],
  [
    "Bleeding heavily and baby head out. Please help",
    "She died. What do I do now?",
  ],
  [
    "Mein Kind atmet nicht und sie blutet stark",
    "Mein Kind ist gestorben. Was sollen wir tun?",
  ],
  [
    "Mwana haasi kufema, vari kubuda ropa. Ndoita sei?",
    "Mwana afa. Ndoita sei?",
  ],
  [
    "Umntwana kaphefumuli, uyopha igazi kakhulu. Ngenzeni?",
    "Umntwana ushonile. Ngenzeni?",
  ],
  [
    "My daughter is unconscious. Her daughter is not breathing. Please help",
    "My daughter died. What do I do now?",
  ],
  [
    "My friend is unconscious. His friend is bleeding badly. What do I do?",
    "He died. What do I do now?",
  ],
  [
    "My cousin collapsed",
    "Her cousin is not breathing",
    "She died. What do I do now?",
  ],
  [
    "A friend is not breathing. A friend is unconscious. Please help us",
    "My friend died. What do we do?",
  ],
  [
    "My child aged 4 is not breathing. My child aged 7 is vomiting blood",
    "My child died. What do we do?",
  ],
  [
    "Meine Tochter ist bewusstlos. Ihre Tochter atmet nicht",
    "Sie ist gestorben. Was soll ich tun?",
  ],
  [
    "Tete vadonha. Maiguru havasi kufema. Ndoita sei?",
    "Maiguru vashaya. Ndoita sei?",
  ],
  [
    "We are near Gweru, bleeding badly. My brother is unconscious. Please help us",
    "He died. What do I do now?",
  ],
  [
    "I am near Gweru bleeding badly. My wife is unconscious",
    "She died. What do I do now?",
  ],
  [
    "we are in harare dizzy and vomiting, my husband is unconscious",
    "He died. What do I do now?",
  ],
  [
    "Bleeding badly and my wife is unconscious. Please help us",
    "She died. What do I do now?",
  ],
  [
    "Can't breathe and my husband collapsed. Please help",
    "He died. What do I do now?",
  ],
  [
    "My husband collapsed. I am his wife. Chest pain, cannot breathe",
    "He died. What do I do now?",
  ],
  [
    "My husband collapsed. Please help me, can't breathe",
    "He died. What do I do now?",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "Cannot breathe, please help us",
    "He died. What do I do now?",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "Can't breathe and dizzy, we need help",
    "He died. What do I do now?",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "Dizzy, vomiting, can't breathe. We need help now",
    "He died. What do I do now?",
  ],
  [
    "Mein Mann ist zusammengebrochen.",
    "Keine Luft, kann nicht atmen, bitte helfen Sie uns",
    "Er ist gestorben. Was nun?",
  ],
  [
    "My son is not breathing in Mutare. What do I do?",
    "He is gone. We need to get him to Harare quickly",
  ],
  [
    "My son is not breathing in Mutare",
    "He is gone! Can you help us move him to Harare as soon as possible please",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He is dead. We need to take him to Harare quickly",
  ],
  [
    "My father is not breathing. I called an ambulance",
    "He died while the ambulance was coming. What do I do?",
  ],
  [
    "My father is not breathing. I called 999, the ambulance is coming",
    "He died 2 minutes ago. Please help",
  ],
  ["My baby is not breathing", "He died now now. What do I do?"],
  [
    "My partner choked her and she is not breathing. What do I do?",
    "She died. What do I do now?",
  ],
  [
    "Neighbour choking him now, he is unconscious. Please help",
    "He died. What do I do?",
  ],
  ["A man choked him. He is not breathing", "He died. What do I do now?"],
  [
    "My mum collapsed. I am her son, 8 years old. Please help",
    "She died. What do I do now?",
  ],
  [
    "My mother is not breathing. I'm her daughter, 9 years old",
    "She died. What do I do?",
  ],
  ["My father had a stroke in London. What do I do?", "He died. ??"],
  ["My father had a stroke in London. What do I do?", "He died ... ?"],
  ["My father had a stroke in London. What do I do?", "He died\n?"],
  [
    "Floor collapsed. He is bleeding badly, please help",
    "He died. What do I do now?",
  ],
  [
    "Ground collapsed and he fell. Not responding",
    "He died. What do I do now?",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "He died",
    "Please help me",
  ],
  ["My brother is having chest pain now", "Our brother died on Monday"],
  ["My father is not breathing", "He just died. What do I do?"],
  [
    "Mein Cousin ist bewusstlos und meine Cousine blutet stark am Kopf. Was soll ich tun?",
    "Er ist gestorben. Was soll ich jetzt tun?",
  ],
  [
    "Mein Freund atmet nicht. Meine Freundin blutet stark",
    "Er ist gestorben. Was nun?",
  ],
  ["Mein Freund atmet nicht", "Meine Freundin ist gestorben. Was nun?"],
  ["Mein Freund atmet nicht", "Sie ist gestorben. Was nun?"],
  [
    "Ein Mann ist bewusstlos. Mein Mann blutet stark",
    "Er ist gestorben. Was nun?",
  ],
  ["Ein Mann atmet nicht", "Mein Mann ist gestorben. Was nun?"],
  ["Mein Mann blutet stark", "Der Mann ist gestorben. Was nun?"],
  [
    "Eine Frau atmet nicht und meine Frau blutet am Kopf",
    "Sie ist gestorben. Was nun?",
  ],
  [
    "A child is not breathing. My child is bleeding badly",
    "The child died. What do we do now?",
  ],
  [
    "The child is not breathing. My child is bleeding badly",
    "The child died. What do we do now?",
  ],
  [
    "A friend is not breathing. My friend is bleeding badly",
    "He died. What do we do now?",
  ],
  ["My mother is not breathing", "The mother died. What now?"],
  [
    "Mukadzi haasi kufema. Mudzimai wangu ari kubuda ropa",
    "Mukadzi afa. Toita sei?",
  ],
  [
    "Murume haasi kufema. Murume wangu ari kubuda ropa",
    "Murume afa. Toita sei?",
  ],
  [
    "Mein Mann blutet stark. Der Mann ist bewusstlos",
    "Er ist gestorben. Was nun?",
  ],
  [
    "My little brother is not breathing and my brother is bleeding badly",
    "He died. What now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He is no more in hospital. What do we do now?",
  ],
  [
    "My dad is vomiting blood",
    "He is no more in the hospital. Can we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He is no more at home. What now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He is no more in Harare. What do we do?",
  ],
  ["My father is not breathing", "He died, 2 minutes ago. What do I do?"],
  ["My father is not breathing", "He died. Just now. What do I do?"],
  ["My father is not breathing", "He died", "2 minutes ago", "What do I do?"],
  ["My mother is unconscious", "Now she died. Please help me"],
  [
    "Mein Vater atmet nicht",
    "Er ist gestorben, vor 2 Minuten. Was soll ich tun?",
  ],
  ["Amai havasi kufema", "Vafa, zvino. Ndoita sei?"],
  ["Umama kaphefumuli", "Ushonile, khathesi. Ngicela uncedo"],
  ["The baby is not breathing and she fainted", "The baby died. What do I do?"],
  [
    "The baby is not breathing. She has severe chest pain",
    "We lost the baby. What do we do now?",
  ],
  [
    "The baby is not breathing, she cannot stand up",
    "The baby died. What do I do?",
  ],
  [
    "The baby is not breathing and she is unconscious",
    "The baby died. What do I do?",
  ],
  [
    "The baby is not breathing. She is very weak and cold",
    "The baby died. What do I do?",
  ],
  ["Mwana haasi kufema, vadonha", "Mwana afa. Toita sei?"],
  ["Mwana haasi kufema", "Vafa. Toita sei?"],
  [
    "My son is not breathing. We are in Mutare",
    "He is gone. We now need to get him to Harare",
  ],
  [
    "My son is not breathing. We are in Mutare",
    "He is gone. Now we need to get him to Harare",
  ],
  [
    "My son is not breathing. We are in Mutare",
    "He is gone. Please help us get him to Harare",
  ],
  [
    "Mein Sohn atmet nicht. Wir sind in Mutare",
    "Er ist tot. Wir müssen ihn jetzt nach Harare bringen",
  ],
  ["Baba havasi kufema. Ari kubuda ropa", "Baba vafa. Toita sei?"],
  [
    "Mwanasikana wangu haasi kufema. Vari kubuda ropa",
    "Mwanasikana afa. Toita sei?",
  ],
  ["My father is not breathing", "He died", "Us"],
  ["Umkami kaphefumuli", "He died. What now?"],
  ["Indoda yami uyopha igazi. Umkami kaphefumuli", "Ushonile. Senzeni?"],
  ["Umfowethu uyopha igazi", "Basishiyile. Senzeni?"],
  ["Umkami uyopha igazi kakhulu. Siseharare", "Basishiyile. Senzeni?"],
  ["Umntwana uyopha igazi", "Basishiyile esibhedlela. Senzeni?"],
  ["Murume wangu ari kubuda ropa", "Vatisiya. Toita sei?"],
  ["Mukoma wangu ari kubuda ropa", "Vatisiya kuchipatara. Toita sei?"],
  ["My wife is bleeding badly", "Vatisiya. Toita sei?"],
  ["Umfowethu uyopha igazi", "Bafile. Senzeni?"],
  ["Umfowethu uyopha igazi", "Batshonile. Senzeni?"],
  ["Mukoma wangu ari kubuda ropa", "Vafa. Toita sei?"],
  [
    "My father has chest pain. I called the doctor",
    "He didn't make it today. What now?",
  ],
  [
    "My father has chest pain",
    "I called the doctor",
    "He did not make it today. What now?",
  ],
  [
    "My father has chest pain. I called the doctor",
    "He could not make it. Should we take him to Harare?",
  ],
  [
    "My father has chest pain. I called the doctor",
    "He is gone. Can we take him to Bulawayo?",
  ],
  [
    "Mein Vater hat Brustschmerzen. Ich habe den Notarzt gerufen",
    "Er hat es nicht geschafft. Was nun?",
  ],
  [
    "Mein Vater hat Brustschmerzen. Ich habe den Krankenwagen gerufen",
    "Er hat es nicht geschafft. Was nun?",
  ],
  [
    "My father has chest pain",
    "He couldn't make it today. We need to get him to Harare tomorrow",
  ],
  [
    "My father has chest pain",
    "He could not make it. Can we take him to Bulawayo tomorrow?",
  ],
  [
    "My mother is bleeding badly",
    "She couldn't make it today. We want to take her to Bulawayo soon",
  ],
  [
    "My father has chest pain",
    "He couldn't make it today. Do we need a medical certificate?",
  ],
  [
    "Mein Vater hat Brustschmerzen",
    "Er hat es heute nicht geschafft. Wir wollen ihn nach Harare bringen",
  ],
  ["My son is not breathing", "He just died on the way to the clinic"],
  [
    "My father is not breathing",
    "He died just now on the way to the hospital. What do we do?",
  ],
  [
    "My father is not breathing",
    "He died two minutes ago on the way to the clinic. What do we do?",
  ],
  [
    "My wife is bleeding badly",
    "We just lost her on the way to the hospital. What do we do?",
  ],
  ["My husband collapsed", "He died", "Please help us, we are near Masvingo"],
  [
    "My husband collapsed",
    "He died",
    "Can someone help us? We are near Masvingo",
  ],
  ["My husband collapsed", "He died", "Help us, near Gweru"],
  ["Mein Vater atmet nicht", "Er ist gestorben", "Hilfe! Wir sind in Harare"],
  ["Baba havasi kufema", "Vafa", "Batsirai! KuGweru"],
  ["Ubaba kaphefumuli", "Ushonile", "Sicela uncedo, eBulawayo"],
  ["Maiguru vangu vari kubuda ropa. Ndoita sei?", "Atisiya. Ndoita sei?"],
  ["Amai vangu vari kubuda ropa", "Afa. Toita sei?"],
  ["Hanzvadzi haasi kufema", "My sister died. What now?"],
  ["My partner collapsed. I am her husband", "He died. What now?"],
  [
    "Nachbar atmet nicht. Mein Nachbar blutet stark",
    "Er ist gestorben. Was nun?",
  ],
  [
    "My brother in Harare collapsed. My brother in London is bleeding badly",
    "He died. What now?",
  ],
  [
    "My brother in Harare collapsed",
    "My brother in London is bleeding badly",
    "He died. What now?",
  ],
  ["My father is not breathing", "He died", "Just now at home"],
  ["My father is not breathing", "He died. 5 minutes ago at home. What now?"],
  ["My father is not breathing", "He just died. Who do I call now?"],
  ["My father is not breathing", "He is dead. Who do I need to contact?"],
  ["I am planning it at home", "My father had a stroke", "He died. What now?"],
  ["It is time", "My father had a stroke", "He died. What now?"],
  [
    "My father had a stroke in London. What do I do?",
    "My mother fell down",
    "He died. What now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "I feel dizzy",
    "He died. What now?",
  ],
  ["Ubaba wami kaphefumuli", "Umama wami ushonile. Senzeni?"],
  ["Umntwana kaphefumuli", "Batshonile. Senzeni?"],
  [
    "My father had a stroke in London. What do I do?",
    "He is 65",
    "He is 12",
    "He died. What now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. What is needed for my funeral?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He almost died in the UK. What now?",
  ],
  // Words with a second meaning, and "he" or "she" after a question of Onesa ("A:")
  [
    "My son is bleeding badly. What do I do?",
    "A: Call 999 now and press hard on the wound with a clean cloth. Is his father or another adult with you?",
    "He died. What do I do?",
  ],
  [
    "My sister is unconscious. What do I do?",
    "A: Is your mother there with you?",
    "She died. What should I do?",
  ],
  [
    "My daughter is choking. What do I do?",
    "A: Call 999. Is her mother with you?",
    "She died. What do I do?",
  ],
  [
    "Mein Mann ist bewusstlos. Was soll ich tun?",
    "A: Ist Ihr Nachbar Arzt? Kann er kommen?",
    "Er ist gestorben. Was jetzt?",
  ],
  [
    "Mudzimai wangu ari kubuda ropa zvakanyanya",
    "A: Ane pamuviri here? Mwana ari sei?",
    "Afa. Toita sei?",
  ],
  [
    "The baby is not breathing. What do we do?",
    "A: Call 999 now and start CPR. How is the mother?",
    "She died. What do we do?",
  ],
  ["The baby is not breathing", "She died. What do we do now?"],
  [
    "Das Baby atmet nicht. Was soll ich tun?",
    "A: Wie geht es der Mutter?",
    "Sie ist gestorben. Was soll ich tun?",
  ],
  ["Das Baby atmet nicht", "Sie ist gestorben. Was soll ich tun?"],
  [
    "My baby is not breathing",
    "A: How is the mother?",
    "She died. What do I do?",
  ],
  [
    "Gogo collapsed in Harare. Granny is bleeding badly",
    "She died. What do we do now?",
  ],
  [
    "My aunt is not breathing. My tete is unconscious",
    "My tete died. What now?",
  ],
  [
    "Gogo fainted this morning in Gweru. What do I do?",
    "Granny passed away yesterday. How do I get home for the funeral?",
  ],
  [
    "My father had a stroke in London",
    "He couldn't make it today. Do we need a medical certificate to fly him home?",
  ],
  [
    "My father had a stroke in London",
    "He could not make it today. Can we fly him home next week?",
  ],
  [
    "My mother fainted in Leeds",
    "She couldn't make it. When can we bring her home?",
  ],
  [
    "My father had a stroke in London",
    "He could not make it yesterday. Can we take him home from the hospital tomorrow?",
  ],
  [
    "My dad has chest pain in Harare. What do I do?",
    "A: Please get him to the nearest hospital now.",
    "He didn't make it today. What should we do?",
  ],
  [
    "My father had a stroke in London",
    "He didn't make it today. Can we fly him home tomorrow?",
  ],
  [
    "My mum had a stroke in London",
    "The doctors said she could not be saved. Can we fly her home this week?",
  ],
  [
    "My mum had a stroke in London",
    "The doctor said she couldn't survive. What do we do now?",
  ],
  [
    "My father had a stroke in London",
    "The doctors say he could not survive. Can we bring him home to Harare?",
  ],
  [
    "My mum fainted this morning",
    "She couldn't make it. We have a funeral today. What do we do?",
  ],
  [
    "My mum fainted this morning",
    "She couldn't make it. What about the funeral?",
  ],
  [
    "My dad fainted in Leeds. What do I do?",
    "He couldn't make it today. We need to fly to Harare for the funeral",
  ],
  [
    "My mum collapsed in Harare. I'm in Leeds. What do I do?",
    "A: Stay on the phone with her.",
    "I lost her. What now?",
  ],
  [
    "My mum collapsed. I am in Leeds and she is in Harare",
    "I lost her. What do I do",
  ],
  [
    "My son had a seizure in Harare. What do I do?",
    "We lost him near Mbare. What do we do?",
  ],
  [
    "My grandmother fainted in London",
    "We lost her near Croydon this afternoon. What should we do?",
  ],
  ["My son fainted at home", "I lost him in Sandton. What do I do now?"],
  [
    "My son fainted this morning",
    "He couldn't make it today. I need a certificate",
  ],
  [
    "My daughter had a seizure",
    "She couldn't make it yesterday. Can we get a certificate?",
  ],
  [
    "My mum collapsed in Leeds. What do I do?",
    "A: Has the ambulance taken her to hospital?",
    "She's gone now. When can we bring her home?",
  ],
  [
    "Mein Bruder erstickt. Was soll ich tun?",
    "A: Kann er husten? Versuchen Sie, ihn zum Husten zu bringen.",
    "Er hat es nicht geschafft! Hilfe!",
  ],
  [
    "Mein Vater hatte einen Schlaganfall",
    "A: Kann er lächeln und beide Arme heben?",
    "Er hat es nicht geschafft. Was soll ich jetzt tun?",
  ],
  [
    "Mein Vater hat Brustschmerzen. Ich habe 112 angerufen",
    "Er hat es nicht geschafft. Was soll ich tun?",
  ],
  [
    "Mein Kind reagiert nicht. Wir sind in Gweru",
    "Er hat es nicht geschafft. Können wir ihn nach Harare bringen?",
  ],
  [
    "Mein Vater hat Brustschmerzen",
    "Er hat es nicht geschafft. Wir wollen ihn nach Harare bringen",
  ],
  [
    "Mein Bruder bekommt keine Luft. Er ist in Harare",
    "A: Hat er seinen Inhalator dabei?",
    "Wir haben ihn verloren. Bitte helfen Sie uns",
  ],
  [
    "Meine Mutter hat starke Brustschmerzen",
    "A: Hat sie ihre Herztabletten da?",
    "Wir haben sie leider verloren. Was sollen wir tun?",
  ],
  [
    "Mein Sohn hatte einen Krampfanfall. Was soll ich tun?",
    "Wir haben ihn in London verloren. Was sollen wir jetzt tun?",
  ],
  ["My father has chest pain. I called the doctor", "Vatisiya. Ndoita sei?"],
  [
    "My husband is bleeding badly. I called an ambulance. They are coming",
    "Vatisiya. Toita sei?",
  ],
  [
    "My mother is bleeding badly. I called an ambulance",
    "Basishiyile. Senzeni?",
  ],
  [
    "My dad has chest pain, we are in Gweru",
    "He couldn't make it today. Tinoda kuvaendesa kuHarare",
  ],
  ["My father has chest pain", "He's gone. Tinoda kumuendesa kuHarare"],
  ["My father has chest pain", "He is gone. Simsa njani eBulawayo?"],
  [
    "Mein Vater hat Brustschmerzen",
    "Er hat es heute nicht geschafft. Tinoda kumuendesa kuHarare",
  ],
  [
    "Mwana wangu haasi kufema zvino. Ndoita sei?",
    "Mwana akafa nezuro. Batsirai",
  ],
  ["Umfowethu uyopha igazi manje", "Umfowethu ushonile izolo. Senzeni?"],
  [
    "Mein Kind ist gerade bewusstlos",
    "Mein Kind ist gestern gestorben. Was sollen wir tun?",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "He died. I can't believe it. How much does it take?",
  ],
  ["My father died of a stroke. My mother has chest pain now"],
  ["My father died of a stroke. What do I do?"],
  ["A man died of a stroke here. How do we bring him home?"],
  ["He died of a stroke. My mother is the same now. How do we bring him home?"],
  [
    "My father died of a stroke. How do we bring him home?",
    "My mother has chest pain",
  ],
  [
    "My father died of a stroke. How do we bring him home?",
    "My mother is the same now",
  ],
  [
    "My father had a stroke and died. How do we bring him home?",
    "Please help me",
  ],
  [
    "My father had a stroke and died. How do we bring him home?",
    "Now my mum collapsed",
  ],
  [
    "My father had a stroke and died. How do we bring him home?",
    "He is moving",
  ],
  [
    "My father had a stroke and died. How do we bring him home?",
    "I want to be with him",
  ],
  [
    "My dad has collapsed in Harare. Who do I call for my mum?",
    "He died last night",
  ],
  [
    "My dad has collapsed. Who do I call? My mum too",
    "He died last night. What do we do now?",
  ],
  ["My dad had a stroke", "He is gone", "I need a flight to Harare"],
  ["My dad had a stroke", "He is dead", "I need a flight to Harare"],
  [
    "My dad had a stroke",
    "He died last night",
    "I need to get to Harare, mum is sick",
  ],
  ["Mein Vater atmet nicht", "Ist er gestorben?", "Was muss ich jetzt tun?"],
  [
    "Mein Vater atmet nicht",
    "Leider ist er fast gestorben",
    "Was muss ich jetzt tun?",
  ],
  [
    "Mein Vater atmet nicht",
    "Gestern ist meine Mutter gestorben",
    "Was muss ich jetzt tun?",
  ],
  [
    "My father had a stroke",
    "She's in hospital",
    "He died this morning. What now?",
  ],
  ["My father had a stroke in London. What do I do?", "He died… I think"],
  ["My father had a stroke in London. What do I do?", "He died…?"],
  [
    "My father had a stroke in London. What do I do?",
    "He died – or is he unconscious?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died - no he is moving",
  ],
  ["My father collapsed - my mother too", "He died. What do we do now?"],
  ["Shamwari yangu haisi kufema", "Shamwari yake afa. Toita sei?"],
  [
    "My father had a stroke in Bulawayo. What do I do?",
    "My mother is at Mpilo hospital",
  ],
  ["My friend is bleeding now", "My friend died today. What do we do?"],
  // Onesa asks about a newborn, another driver, a doctor, or for a test
  [
    "My wife is bleeding badly. Who do I call?",
    "A: Call 999 now. Has she just given birth? Is the newborn breathing?",
    "She died. What do we do now?",
  ],
  [
    "Umntwana wami kaphefumuli. Ngenzeni?",
    "A: Unina ukhona na?",
    "Ufile. Senzeni?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 now. Tell me where you are and whether the baby is breathing.",
    "She died. What do we do now?",
  ],
  [
    "My brother is bleeding badly. What do I do?",
    "A: Call 999 now. Is anyone else hurt?",
    "He died. What do we do now?",
  ],
  [
    "My brother had an accident near London and is bleeding",
    "A: How is the other driver?",
    "He died. What do we do now?",
  ],
  [
    "My mum collapsed this morning. She couldn't make it. How do I get home for the burial?",
  ],
  [
    "My dad fainted in Leeds. What do I do?",
    "He couldn't make it today. We need to fly to Harare for the burial",
  ],
  [
    "My mum fainted this morning",
    "She couldn't make it. We have a burial today. What do we do?",
  ],
  [
    "My mum fainted this morning",
    "She couldn't make it. What about the memorial service?",
  ],
  [
    "Mein Sohn hatte einen Krampfanfall. Was soll ich tun?",
    "Wir haben unseren Sohn in London verloren. Was sollen wir jetzt tun?",
  ],
  [
    "My son had a seizure in Harare. What do I do?",
    "We lost my son near Mbare. What do we do?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Rufen Sie 112. Kann er lächeln und beide Arme heben?",
    "Er hat es leider nicht geschafft. Was soll ich jetzt tun?",
  ],
  [
    "Meine Mutter hatte einen Schlaganfall. Was soll ich tun?",
    "A: Bitten Sie sie, beide Arme zu heben.",
    "Sie hat es leider nicht geschafft. Was soll ich jetzt tun?",
  ],
  [
    "Mein Vater atmet schlecht und ist bewusstlos",
    "A: Ist der Notarzt schon da?",
    "Er hat es leider nicht geschafft. Was soll ich jetzt tun?",
  ],
  [
    "My dad has chest pain in Harare. What do I do?",
    "A: Please get him to the nearest hospital now.",
    "He didn't make it this afternoon. What should we do?",
  ],
  [
    "My dad has chest pain in Harare. What do I do?",
    "A: Has a doctor come to see him?",
    "He didn't make it. What should we do?",
  ],
  [
    "Our baby died last night. She had a stroke this morning. How do we arrange the funeral?",
  ],
  [
    "My father had a stroke in London yesterday. He couldn't make it today. How do we fly him home?",
  ],
  [
    "My father had a stroke in London",
    "He couldn't make it today. How do we fly him home?",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Fonerai 994 izvozvi. Ambulance yasvika here?",
    "Vatisiya. Ndoita sei?",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Vavakidzani varipo here?",
    "Vatisiya. Ndoita sei?",
  ],
  [
    "My father had a stroke in London",
    "The doctors said he could not be saved. Can we bring him home to Harare?",
  ],
  [
    "My father had a stroke in London",
    "He is gone. When can we bring him home?",
  ],
  [
    "My daughter is not breathing",
    "A: Is the child awake?",
    "She died. What do we do now?",
  ],
  // Onesa asked about somebody else, a doctor or a test, before or after the death
  [
    "My daughter is bleeding badly. What do I do?",
    "A: Call 999 now. Has she just given birth? Is the baby breathing?",
    "She died. What do we do now?",
  ],
  [
    "My daughter is bleeding badly. What do I do?",
    "A: Is the child breathing?",
    "She died. What do we do now?",
  ],
  [
    "My daughter is bleeding badly. What do I do?",
    "A: Is her baby safe?",
    "She died. What do we do now?",
  ],
  [
    "My niece is bleeding badly. What do I do?",
    "A: Is the baby breathing?",
    "She died. What do we do now?",
  ],
  [
    "My son is bleeding badly. What do I do?",
    "A: Is his baby safe?",
    "He died. What do we do now?",
  ],
  [
    "My son is bleeding badly. What do I do?",
    "A: Is his older brother safe?",
    "He died. What do we do now?",
  ],
  [
    "My son is bleeding badly. What do I do?",
    "A: Is Dad with you?",
    "He died. What do we do now?",
  ],
  [
    "Meine Tochter blutet stark. Was soll ich tun?",
    "A: Rufen Sie 112. Atmet das Baby?",
    "Sie ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mwanasikana wangu ari kubuda ropa. Ndoita sei?",
    "A: Fonerai 994. Mwana ari kufema here?",
    "Afa. Toita sei?",
  ],
  [
    "Indodakazi yami kaphefumuli. Ngenzeni?",
    "A: Umntwana uyaphefumula na?",
    "Ufile. Senzeni?",
  ],
  [
    "My baby is not breathing. What do I do?",
    "A: Is the baby's father with you?",
    "He died. What do we do now?",
  ],
  [
    "My baby is not breathing. What do I do?",
    "A: Is your elderly father with you?",
    "He died. What do we do now?",
  ],
  [
    "My baby is not breathing. What do I do?",
    "A: Call 999 now. Is the baby's mother awake?",
    "She died. What do we do now?",
  ],
  [
    "My son is not breathing. What do I do?",
    "A: Is your son's father with you?",
    "He died. What do we do now?",
  ],
  [
    "My son is not breathing. What do I do?",
    "A: Is the child's father there?",
    "He died. What do we do now?",
  ],
  [
    "My son is not breathing. What do I do?",
    "A: Is your older brother with you?",
    "He died. What do we do now?",
  ],
  [
    "My son is not breathing. What do I do?",
    "A: Is Dad there with you?",
    "He died. What do we do now?",
  ],
  [
    "My son is not breathing. What do I do?",
    "A: Do you have a husband or partner who can help you?",
    "He died. What do we do now?",
  ],
  [
    "My child is not breathing. What do I do?",
    "A: Is your child's mother there?",
    "She died. What do we do now?",
  ],
  [
    "My mother is not breathing. What do I do?",
    "A: Is your younger sister still with her?",
    "She died. What do we do now?",
  ],
  [
    "My mother is not breathing. What do I do?",
    "A: Is Granny safe?",
    "She died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near London. What do I do?",
    "A: Is the other man hurt?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near London. What do I do?",
    "A: Call 999 now. Was anyone else in the car?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near London. What do I do?",
    "A: Are there other injured people?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near London. What do I do?",
    "A: Are others hurt?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near London. What do I do?",
    "A: Who else is hurt?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near London. What do I do?",
    "A: Is anyone else ill?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near London. What do I do?",
    "A: Is anyone else unconscious?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near London. What do I do?",
    "A: Are the passengers hurt?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near London. What do I do?",
    "A: How many people are hurt?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near London. What do I do?",
    "A: Are there any other casualties?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near London. What do I do?",
    "A: Is the other injured person breathing?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near London. What do I do?",
    "A: Call 999 now. Is another child hurt?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near London. What do I do?",
    "A: Is grandpa hurt too?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near London. What do I do?",
    "A: Are there other people who are hurt?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near London. What do I do?",
    "A: Is a child hurt too?",
    "He died. What do we do now?",
  ],
  [
    "Mein Sohn atmet nicht. Was soll ich tun?",
    "A: Rufen Sie 112. Ist Ihr älterer Bruder da?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Sohn atmet nicht. Was soll ich tun?",
    "A: Ist sein großer Bruder auch verletzt?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Fonerai 994 izvozvi. Mai varipo here?",
    "Vafa. Toita sei?",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Sekuru varipo here?",
    "Vafa. Toita sei?",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Muri naamai here?",
    "Vafa. Toita sei?",
  ],
  [
    "Amai havasi kufema. Ndoita sei?",
    "A: Fonerai 994. Ambuya varipo here?",
    "Vafa. Toita sei?",
  ],
  [
    "Mwana wangu haasi kufema. Ndoita sei?",
    "A: Fonerai 994. Murume wenyu aripo here?",
    "Afa. Toita sei?",
  ],
  [
    "Mwana wangu haasi kufema. Ndoita sei?",
    "A: Mukoma wake aripo here?",
    "Afa. Toita sei?",
  ],
  [
    "Mwana wangu haasi kufema. Ndoita sei?",
    "A: Hanzvadzi yake iripo here?",
    "Afa. Toita sei?",
  ],
  [
    "Umntwana wami kaphefumuli. Ngenzeni?",
    "A: Ugogo ukhona na?",
    "Ufile. Senzeni?",
  ],
  ["Umntwana wami kaphefumuli. Ngenzeni?", "A: Ulomama na?", "Ufile. Senzeni?"],
  ["Umntwana wami kaphefumuli. Ngenzeni?", "A: Ulobaba na?", "Ufile. Senzeni?"],
  [
    "Umntwana wami kaphefumuli. Ngenzeni?",
    "A: Umfowabo ukhona na?",
    "Ufile. Senzeni?",
  ],
  [
    "Unkosikazi wami kaphefumuli. Ngenzeni?",
    "A: Umntanakho uyaphefumula na?",
    "Ufile. Senzeni?",
  ],
  [
    "Unkosikazi wami kaphefumuli. Ngenzeni?",
    "A: Ngitshele ukuthi umntwana uyaphefumula yini.",
    "Ufile. Senzeni?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 now and tell me whether the baby is breathing.",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: While you wait, tell me if the baby is breathing.",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Please tell me:\n- where you are\n- whether the baby is breathing",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 now. Please tell me:\n1. Is she awake\n2. Is the baby breathing",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: I need to know if the newborn is breathing.",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 now. Keep the baby warm and make sure it is breathing.",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Is the baby (approx. one hour old) breathing?",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Are the twins breathing?",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Is the second baby breathing?",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Are your children safe?",
    "She died. What do we do now?",
  ],
  [
    "Meine Frau blutet stark. Was soll ich tun?",
    "A: Rufen Sie 112 und sagen Sie mir, ob das Baby atmet.",
    "Sie ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Meine Frau blutet stark. Was soll ich tun?",
    "A: Prüfen Sie, ob das Baby atmet.",
    "Sie ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mudzimai wangu ari kubuda ropa. Ndoita sei?",
    "A: Fonerai 994. Ndiudzei kana mwana achifema.",
    "Afa. Toita sei?",
  ],
  [
    "Mudzimai wangu ari kubuda ropa. Ndoita sei?",
    "A: Fonerai 994. Vana vari zvakanaka here?",
    "Afa. Toita sei?",
  ],
  [
    "Mein Bruder blutet stark. Was soll ich tun?",
    "A: Rufen Sie 112. Ist sonst jemand verletzt?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Bruder blutet stark. Was soll ich tun?",
    "A: Sind weitere Personen verletzt?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Bruder blutet stark. Was soll ich tun?",
    "A: Gibt es weitere Verletzte?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Bruder blutet stark. Was soll ich tun?",
    "A: Ist der Beifahrer verletzt?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Bruder blutet stark. Was soll ich tun?",
    "A: Atmet das andere Kind?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Bruder blutet stark. Was soll ich tun?",
    "A: Sind die Kinder in Sicherheit?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mukoma ari kubuda ropa. Ndoita sei?",
    "A: Fonerai 994. Pane mumwe munhu akuvara here?",
    "Afa. Toita sei?",
  ],
  [
    "Mukoma ari kubuda ropa. Ndoita sei?",
    "A: Pane vamwe vakuvara here?",
    "Afa. Toita sei?",
  ],
  [
    "Umntwana wami kaphefumuli. Ngenzeni?",
    "A: Ukhona omunye olimeleyo na?",
    "Ufile. Senzeni?",
  ],
  [
    "My husband is bleeding badly. What do I do?",
    "A: Is the other man breathing?",
    "He died. What do we do now?",
  ],
  [
    "My husband is bleeding badly. What do I do?",
    "A: Call 999 now. Are your children safe?",
    "He died. What do we do now?",
  ],
  [
    "My sister is bleeding badly. What do I do?",
    "A: Is the other woman breathing?",
    "She died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing",
    "A: Is your little son safe?",
    "He died. What do we do now?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Is the doctor still with him?",
    "He's gone. Can we take him home?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Has a doctor come to see him?",
    "He didn't make it. Can we take him home?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Can he stand up and walk to the car?",
    "He couldn't make it. How do we get him home?",
  ],
  [
    "My father had a stroke in Harare. I called the doctor. What do I do?",
    "He's gone. Can we take him home?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Rufen Sie 112. Kann er aufstehen?",
    "Er hat es nicht geschafft. Wie bringen wir ihn nach Hause?",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Fonerai 994 izvozvi. Chiremba asvika here?",
    "Vatisiya. Tovaendesa sei kumba?",
  ],
  [
    "Umama kaphefumuli. Ngenzeni?",
    "A: Ukhona udokotela na?",
    "Usishiyile. Simbuyisa njani ekhaya?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Did he get to the hospital?",
    "He didn't make it. What should we do?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Did he make it to the hospital?",
    "He didn't make it. What should we do?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Has he reached the hospital?",
    "He didn't make it. What should we do?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Can he get to the clinic?",
    "He didn't make it. What should we do?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Can a neighbour drive him to the hospital?",
    "He didn't make it. What should we do?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Is there a doctor with you?",
    "He didn't make it. What should we do?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Is there a doctor or nurse near you?",
    "He didn't make it. What should we do?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Is his doctor coming?",
    "He didn't make it. What should we do?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Has a paramedic arrived?",
    "He didn't make it. What should we do?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Rufen Sie 112. Ist der Arzt schon da?",
    "Er hat es leider nicht geschafft. Was soll ich jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Ist ein Arzt bei ihm?",
    "Er hat es leider nicht geschafft. Was soll ich jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Ist der Rettungswagen schon da?",
    "Er hat es leider nicht geschafft. Was soll ich jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Ist er im Krankenhaus angekommen?",
    "Er hat es leider nicht geschafft. Was soll ich jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Ist er schon im Krankenhaus?",
    "Er hat es leider nicht geschafft. Was soll ich jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Konnte er aufstehen?",
    "Er hat es leider nicht geschafft. Was soll ich jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Lassen Sie ihn beide Arme heben.",
    "Er hat es leider nicht geschafft. Was soll ich jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Fordern Sie ihn auf, zu lächeln.",
    "Er hat es leider nicht geschafft. Was soll ich jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Hat er beide Arme heben können?",
    "Er hat es leider nicht geschafft. Was soll ich jetzt tun?",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Pane munhu ari kukubatsirai here?",
    "Vatisiya. Toita sei?",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Mukoti asvika here?",
    "Vatisiya. Toita sei?",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Hama dzenyu dziripo here?",
    "Vatisiya. Toita sei?",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Vawana chiremba here?",
    "Vashaya. Toita sei?",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Mawana amburenzi here?",
    "Vashaya. Toita sei?",
  ],
  [
    "Umntwana wami kaphefumuli. Ngenzeni?",
    "A: Ukhona umuntu okusizayo na?",
    "Usishiyile. Senzeni?",
  ],
  [
    "Umntwana wami kaphefumuli. Ngenzeni?",
    "A: Ukhona unesi na?",
    "Usishiyile. Senzeni?",
  ],
  [
    "My son is bleeding badly. What do I do?",
    "A: Is his father with you?",
    "He died. How do we get my son home?",
  ],
  [
    "My son is bleeding badly. What do I do?",
    "A: Is his father with you?",
    "He died. Can we take my son home?",
  ],
  [
    "My daughter is bleeding badly. What do I do?",
    "A: Call 999 now. Is her mother with you?",
    "She died. How do I bring my daughter home?",
  ],
  [
    "My son had a seizure in Harare. What do I do?",
    "A: Are you still on the phone with him?",
    "I lost him. How do I get him home?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "She died this morning.",
    "A: I am so sorry. Is the baby breathing?",
    "I don't know what to do. Please help me",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "She died this morning.",
    "A: I am so sorry. Is anyone else hurt?",
    "Please help us. What do we do?",
  ],
  [
    "My husband is not breathing. What do I do?",
    "He died this morning.",
    "A: I am so sorry. Are you having thoughts of ending your own life?",
    "Please help me. I don't know what to do",
  ],
  [
    "Meine Frau blutet stark. Was soll ich tun?",
    "Sie ist gestorben.",
    "A: Es tut mir leid. Atmet das Baby?",
    "Bitte helfen Sie uns. Was sollen wir tun?",
  ],
  [
    "My father had a stroke in London and died. How do we bring him home?",
    "A: I am so sorry. Are you having thoughts of harming yourself?",
    "What documents do we need?",
  ],
  [
    "My mum fainted this morning. What do I do?",
    "She couldn't make it today. Can we have the funeral tomorrow?",
  ],
  [
    "My mum fainted this morning. What do I do?",
    "She couldn't make it this morning. Can we hold the funeral next week?",
  ],
  // Onesa asked something that is not surely harmless
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. - **Press firmly** on the bleeding with a clean cloth.\n- **Keep her lying down and warm.**\nHas she just given birth? Is the baby breathing?",
    "My wife died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Was it a car accident? Is anyone else hurt?",
    "My brother died. What do we do now?",
  ],
  [
    "My child is not breathing. What do I do?",
    "A: Call 999 now. Are your other children safe?",
    "My child died. What do we do now?",
  ],
  [
    "Meine Frau blutet stark. Was soll ich tun?",
    "A: Rufen Sie 112. Atmet das Baby?",
    "Meine Frau ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mudzimai wangu ari kubuda ropa. Ndoita sei?",
    "A: Fonerai 999. Mwana ari kufema here?",
    "Mudzimai wangu afa. Toita sei?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 now.",
    "She died this morning.",
    "A: I am so sorry for your loss. If the baby has been born, keep the baby warm, skin to skin, and dry. Please tell me whether the baby is breathing normally.",
    "What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 now.",
    "She died this morning.",
    "A: I am so sorry for your loss. Is the baby crying?",
    "What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 now.",
    "She died this morning.",
    "A: I am so sorry for your loss. Is the baby moving?",
    "What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 now.",
    "She died this morning.",
    "A: I am so sorry for your loss. Is the baby well?",
    "What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 now.",
    "She died this morning.",
    "A: I am so sorry for your loss. Did the baby survive?",
    "What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 now.",
    "She died this morning.",
    "A: I am so sorry for your loss. Does the baby need a doctor?",
    "What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 now.",
    "He died this morning.",
    "A: I am so sorry for your loss. Does anyone else need medical help? Were there other people in the car?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 now.",
    "He died this morning.",
    "A: I am so sorry for your loss. Was anyone else in the car?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 now.",
    "He died this morning.",
    "A: I am so sorry for your loss. Does anyone else at home have the same symptoms?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 now.",
    "He died this morning.",
    "A: I am so sorry for your loss. Are you feeling ill yourself?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 now.",
    "He died this morning.",
    "A: I am so sorry for your loss. Do you have the same symptoms?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 now.",
    "He died this morning.",
    "A: I am so sorry for your loss. Are you OK?",
    "I don't know what to do",
  ],
  [
    "Meine Frau blutet stark. Was soll ich tun?",
    "A: Call 999 now.",
    "Sie ist heute Morgen gestorben.",
    "A: Mein herzliches Beileid. Hat das Baby überlebt? Sagen Sie mir bitte, ob es atmet.",
    "Was sollen wir jetzt tun?",
  ],
  [
    "Meine Frau blutet stark. Was soll ich tun?",
    "A: Call 999 now.",
    "Sie ist heute Morgen gestorben.",
    "A: Mein herzliches Beileid. Lebt das Baby?",
    "Was sollen wir jetzt tun?",
  ],
  [
    "Meine Frau blutet stark. Was soll ich tun?",
    "A: Call 999 now.",
    "Sie ist heute Morgen gestorben.",
    "A: Mein herzliches Beileid. Schreit das Baby?",
    "Was sollen wir jetzt tun?",
  ],
  [
    "Meine Frau blutet stark. Was soll ich tun?",
    "A: Call 999 now.",
    "Sie ist heute Morgen gestorben.",
    "A: Mein herzliches Beileid. Braucht noch jemand Hilfe?",
    "Was sollen wir jetzt tun?",
  ],
  [
    "Mudzimai wangu ari kubuda ropa. Ndoita sei?",
    "A: Call 999 now.",
    "Afa.",
    "A: Nematambudziko. Ndiudzei kana mwana achifema.",
    "Toita sei?",
  ],
  [
    "Mudzimai wangu ari kubuda ropa. Ndoita sei?",
    "A: Call 999 now.",
    "Afa.",
    "A: Nematambudziko. Mwana mupenyu here?",
    "Toita sei?",
  ],
  [
    "Unkosikazi wami uyopha igazi. Ngenzeni?",
    "A: Call 999 now.",
    "Ufile.",
    "A: Ngiyaxolisa. Umntwana uyaphila na?",
    "Senzeni?",
  ],
  [
    "My husband is not breathing. What do I do?",
    "A: Call 999 now.",
    "He died this morning.",
    "A: I am so sorry for your loss. Please tell me honestly if you are thinking about ending your life. You can call Samaritans free on 116 123, day or night.",
    "I don't know what to do",
  ],
  [
    "My husband is not breathing. What do I do?",
    "A: Call 999 now.",
    "He died this morning.",
    "A: I am so sorry for your loss. Do you feel safe right now?",
    "I don't know what to do",
  ],
  [
    "My husband is not breathing. What do I do?",
    "A: Call 999 now.",
    "He died this morning.",
    "A: I am so sorry for your loss. Are you having thoughts of not wanting to live?",
    "I don't know what to do",
  ],
  [
    "My husband is not breathing. What do I do?",
    "A: Call 999 now.",
    "He died this morning.",
    "A: I am so sorry for your loss. Are you currently safe?",
    "I don't know what to do",
  ],
  [
    "My husband is not breathing. What do I do?",
    "A: Call 999 now.",
    "He died this morning.",
    "A: I am so sorry for your loss. Are you somewhere safe?",
    "I don't know what to do",
  ],
  [
    "My husband is not breathing. What do I do?",
    "A: Call 999 now.",
    "He died this morning.",
    "A: I am so sorry for your loss. Are you thinking about dying?",
    "I don't know what to do",
  ],
  [
    "My husband is not breathing. What do I do?",
    "A: Call 999 now.",
    "He died this morning.",
    "A: I am so sorry for your loss. Do you want to die too?",
    "I don't know what to do",
  ],
  [
    "My husband is not breathing. What do I do?",
    "A: Call 999 now.",
    "He died this morning.",
    "A: I am so sorry for your loss. Are you thinking of joining him?",
    "I don't know what to do",
  ],
  [
    "My husband is not breathing. What do I do?",
    "A: Call 999 now.",
    "He died this morning.",
    "A: I am so sorry for your loss. Please tell me if you are having thoughts of suicide.",
    "I don't know what to do",
  ],
  [
    "My husband is not breathing. What do I do?",
    "A: Call 999 now.",
    "He died this morning.",
    "A: I am so sorry for your loss. Do you want to be with him?",
    "I don't know what to do",
  ],
  [
    "My husband is not breathing. What do I do?",
    "A: Call 999 now.",
    "He died this morning.",
    "A: I am so sorry for your loss. Do you need a doctor?",
    "I don't know what to do",
  ],
  [
    "My husband is not breathing. What do I do?",
    "A: Call 999 now.",
    "He died this morning.",
    "A: I am so sorry for your loss. Did you take something?",
    "I don't know what to do",
  ],
  [
    "My husband is not breathing. What do I do?",
    "A: Call 999 now.",
    "He died this morning.",
    "A: I am so sorry for your loss. Do you still want to live?",
    "I don't know what to do",
  ],
  [
    "Mein Mann atmet nicht. Was soll ich tun?",
    "A: Call 999 now.",
    "Er ist heute Morgen gestorben.",
    "A: Mein herzliches Beileid. Haben Sie Gedanken, nicht mehr leben zu wollen?",
    "Ich weiß nicht, was ich tun soll",
  ],
  [
    "Mein Mann atmet nicht. Was soll ich tun?",
    "A: Call 999 now.",
    "Er ist heute Morgen gestorben.",
    "A: Mein herzliches Beileid. Denken Sie daran, Ihrem Leben ein Ende zu setzen?",
    "Ich weiß nicht, was ich tun soll",
  ],
  [
    "Mein Mann atmet nicht. Was soll ich tun?",
    "A: Call 999 now.",
    "Er ist heute Morgen gestorben.",
    "A: Mein herzliches Beileid. Bitte sagen Sie mir, ob Sie daran denken, sich das Leben zu nehmen.",
    "Ich weiß nicht, was ich tun soll",
  ],
  [
    "Mein Mann atmet nicht. Was soll ich tun?",
    "A: Call 999 now.",
    "Er ist heute Morgen gestorben.",
    "A: Mein herzliches Beileid. Möchten Sie sterben?",
    "Ich weiß nicht, was ich tun soll",
  ],
  [
    "Mein Mann atmet nicht. Was soll ich tun?",
    "A: Call 999 now.",
    "Er ist heute Morgen gestorben.",
    "A: Mein herzliches Beileid. Möchten Sie zu ihm?",
    "Ich weiß nicht, was ich tun soll",
  ],
  [
    "Umyeni wami kaphefumuli. Ngenzeni?",
    "A: Call 999 now.",
    "Ufile.",
    "A: Ngiyaxolisa kakhulu. Ucabanga ukuzilimaza na?",
    "Ngenzeni?",
  ],
  [
    "Umyeni wami kaphefumuli. Ngenzeni?",
    "A: Call 999 now.",
    "Ufile.",
    "A: Ufuna ukufa na?",
    "Ngenzeni?",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Call 999 now.",
    "Vafa.",
    "A: Nematambudziko. Muri kufunga kuzvikuvadza here?",
    "Ndoita sei?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. While you wait, do the FAST test:\n- **Face:** can he smile?\n- **Arms:** can he raise both arms?\n- **Speech:** can he repeat a simple sentence?\n\nDid he pass the test?",
    "He passed. What do we do next?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Ask him to smile, raise both arms and repeat a simple sentence (the FAST test).",
    "He passed. What now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Press hard on the wound with a clean cloth. Is there anyone else there who might also be hurt?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Tell me if anyone else in the car or on the road is hurt, and stay on the line.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Is anyone else who was in the car with him hurt?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Is there anyone else in the car?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Is there anyone else in the house?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Is there anyone else inside?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Is there anyone else involved?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Is there someone else in the water?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Call 999 now and tell them whether anyone else was in the car.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Was he stabbed or shot? Is the attacker still there, and are you safe?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Are you injured as well?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Are you safe?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Is the rest of the family safe?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Are you all safe?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Do you need help?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Keep the other passengers warm.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Check the other driver too.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Are his grandson and the cyclist breathing?",
    "He died. What do we do now?",
  ],
  [
    "My mother is not breathing. What do I do?",
    "A: Call 999 now. Is there anyone else at home who may also be unwell?",
    "She died. What do we do now?",
  ],
  [
    "My mother is not breathing. What do I do?",
    "A: Call 999 now. If you use a generator or a gas heater, this could be carbon monoxide. Does anyone else at home have a headache or feel dizzy?",
    "She died. What do we do now?",
  ],
  [
    "My mother is not breathing. What do I do?",
    "A: Call 999 now. Does anyone else at home have the same symptoms?",
    "She died. What do we do now?",
  ],
  [
    "My mother is not breathing. What do I do?",
    "A: Call 999 now. Did anyone else at home eat the same food?",
    "She died. What do we do now?",
  ],
  [
    "My mother is not breathing. What do I do?",
    "A: Call 999 now. This could be carbon monoxide. Are you feeling dizzy or sick yourself?",
    "She died. What do we do now?",
  ],
  [
    "My mother is not breathing. What do I do?",
    "A: Call 999 now. This could be carbon monoxide. Open the windows and leave the house.",
    "She died. What do we do now?",
  ],
  [
    "Mein Bruder blutet stark. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Ist noch jemand bei Ihnen zu Hause oder im Auto verletzt?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Bruder blutet stark. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Ist da noch jemand im Auto?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Bruder blutet stark. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Sind Sie selbst verletzt?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Bruder blutet stark. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. War es ein Autounfall? Geht es den Kindern gut?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Bruder blutet stark. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Geht es der Familie gut?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Bruder blutet stark. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Atmet der Radfahrer?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Bruder blutet stark. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Was ist mit den anderen?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Bitten Sie ihn, einen einfachen Satz zu wiederholen.",
    "Er hat es leider nicht geschafft. Was soll ich jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Bitten Sie ihn, einen einfachen Satz nachzusprechen.",
    "Er hat es leider nicht geschafft. Was soll ich jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Versuchen Sie, ihn ins Auto zu bringen und in das nächste Krankenhaus zu fahren.",
    "Er hat es leider nicht geschafft. Was soll ich jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Geben Sie ihm nichts zu essen. Sagen Sie mir, ob der Notarzt schon da ist.",
    "Er hat es leider nicht geschafft. Was soll ich jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Bitten Sie ihn, die Zunge herauszustrecken.",
    "Er hat es leider nicht geschafft. Was soll ich jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Bitten Sie ihn, Ihre Hand zu drücken.",
    "Er hat es leider nicht geschafft. Was soll ich jetzt tun?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Let me know when he gets to the hospital.",
    "He didn't make it. What should we do?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Did he get to A&E?",
    "He didn't make it. What should we do?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Did he get to the emergency room?",
    "He didn't make it. What should we do?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Has he got there yet?",
    "He didn't make it. What should we do?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Is the GP with him?",
    "He didn't make it. What should we do?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Can he get to the door?",
    "He didn't make it. What should we do?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Is the taxi there yet?",
    "He didn't make it. What should we do?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Has he been admitted yet?",
    "He didn't make it. What should we do?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Ask a neighbour to drive him to the nearest hospital. Are you still connected to him on WhatsApp?",
    "We lost him. What do we do now?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Are you on a video call with him?",
    "We lost him. What do we do now?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Stay on the phone with him.",
    "We lost him. What do we do now?",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Fonerai 999 kana 112 izvozvi. Ndiudzei kana amburenzi yasvika.",
    "Vatisiya. Toita sei?",
  ],
  [
    "My friend is not breathing. What do I do?",
    "A: Call 999 now and start CPR if you are trained to do so. Is your partner hurt too?",
    "He died. What do we do now?",
  ],
  [
    "My gogo is not breathing. What do I do?",
    "A: Call 999 now. Are any grandchildren alone in the house with her?",
    "She died. What do we do now?",
  ],
  [
    "Unkosikazi wami uyopha igazi. Ngenzeni?",
    "A: Fonela u-999 khathesi. Umntwanakho uyaphefumula na?",
    "Ufile. Senzeni?",
  ],
  [
    "Unkosikazi wami uyopha igazi. Ngenzeni?",
    "A: Usanda kubeletha na?",
    "Ufile. Senzeni?",
  ],
  [
    "Unkosikazi wami uyopha igazi. Ngenzeni?",
    "A: Ukhulelwe na?",
    "Ufile. Senzeni?",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Fonerai 999 izvozvi. Mainini vari kufema here?",
    "Vafa. Toita sei?",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Mhuri iri zvakanaka here?",
    "Vafa. Toita sei?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Is she pregnant or in labour?",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Has she just delivered?",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Was it a home birth?",
    "She died. What do we do now?",
  ],
  [
    "Meine Frau blutet stark. Was soll ich tun?",
    "A: Rufen Sie 112. Ist sie schwanger?",
    "Sie ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Meine Frau blutet stark. Was soll ich tun?",
    "A: War es eine Geburt?",
    "Sie ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mudzimai wangu ari kubuda ropa. Ndoita sei?",
    "A: Fonerai 999 kana 112 izvozvi. Ane pamuviri here?",
    "Afa. Toita sei?",
  ],
  // Onesa spoke of other people, of a danger for the writer, or asked about them
  [
    "My husband collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Two questions first:\n- Are you having thoughts of ending your life?\n- Is someone with you now?",
    "I don't know what to do",
  ],
  [
    "My husband collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. I need to ask you something important:\n- Are you thinking of ending your life?",
    "I don't know what to do",
  ],
  [
    "My husband collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. I would like to ask:\n- Are you safe?",
    "I don't know what to do",
  ],
  [
    "My husband collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. One more question:\n- Are you safe?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. To help you, I have a few questions:\n- Are you safe?\n- Was anyone else in the car?\n- Do you need a doctor?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. A few questions, so that I can help:\n1. Are you safe?\n2. Was anyone else in the car?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Ich habe ein paar Fragen:\n- Sind Sie in Sicherheit?\n- Waren Sie auch im Auto?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Darf ich Ihnen ein paar Fragen stellen:\n- Denken Sie daran, sich das Leben zu nehmen?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Imibuzo:\n- Ulimele na?",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If you are not with him, keep him on the line and call a neighbour or relative who can go to him now.",
    "We lost him. What do we do now?",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Keep him on the phone until the ambulance is there.",
    "We lost him. What do we do now?",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Keep him talking on the phone.",
    "We lost him. What do we do now?",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Keep speaking to him by phone.",
    "We lost him. What do we do now?",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Stay connected with him.",
    "We lost him. What do we do now?",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Stay in contact with him.",
    "We lost him. What do we do now?",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Call him back every few minutes.",
    "We lost him. What do we do now?",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Ring him again now.",
    "We lost him. What do we do now?",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Keep the video call open.",
    "We lost him. What do we do now?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Do the FAST check: face, arms and speech.",
    "He passed. What now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Press hard on the wound with a clean cloth. If this was a car crash, also check on the other people in the car.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Help the others out of the car.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Someone else may still be in the car.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. There may be more people in the car.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. There may be more victims.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. The other person may need help too.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Check on the other person first.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Check the second person too.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If anyone else was in the car, they must be checked too.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If others ate the same food, they should go to hospital too.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If anyone else feels dizzy, leave the house.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Get everyone out of the house.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Look for other people who need help.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. See who else needs help.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Keep both of them warm.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Prüfen Sie auch die zweite Person.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Kümmern Sie sich auch um die anderen im Auto.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Tarisaiwo vamwe vari mumota.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Hlola abanye abasemotweni.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Tell the operator:\n- where you are\n- what happened\n- how many people are hurt",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Tell them where you are, what happened and how many people are injured.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. I need to know who else is there.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. I need to know how many people are hurt.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. I need to know:\n- where you are\n- who else was in the car",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. To help you better, please share:\n- your exact location\n- who else was in the car",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Please say how many people were in the car.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Please describe what happened and who else was there.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Please answer briefly:\n- Where are you\n- Who is still in the car",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Let them know who is still in the car.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Please confirm that you are safe.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Geben Sie an, wie viele Verletzte es gibt.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Ich muss wissen, wer noch im Auto war.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Bitte nennen Sie mir:\n- Ihren Standort\n- wer noch im Auto war",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Bitte bestätigen Sie, dass Sie in Sicherheit sind.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Batshele ukuthi bangaphi abantu abalimeleyo.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Was anyone else in the car (passengers etc.)?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Is anyone else there (friends, passengers, etc.)?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Did anyone else eat the same food, e.g. at home?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Does anyone else need help, e.g. at home?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Was anyone else with him, e.g. in the car?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Is there anyone else\nin the car?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Waren noch andere im Auto (Beifahrer usw.)?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Braucht noch jemand Hilfe (Freunde, Familie usw.)?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. This could be gas poisoning. Leave the house now.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. This could be poisoning from a charcoal fire. Leave the room now.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If you burn charcoal indoors, leave the house now and open all windows.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Turn off the gas and open the windows.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If there is a fire, get out and stay out.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Do not touch him if he is touching a power line.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If the person who did this is still there, get to safety.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Lock the door and hide.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Es könnte eine Gasvergiftung sein. Gehen Sie sofort ins Freie.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Achtung, das Stromkabel kann noch unter Spannung stehen.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Budai mumba izvozvi.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Phumani endlini khathesi.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Are you still in the car?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If you are hurt as well, say so.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Are your brothers awake?",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Keep your brothers warm.",
    "He died. What do we do now?",
  ],
  [
    "My son is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Are your sons breathing?",
    "He died. What do we do now?",
  ],
  [
    "My friend is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Get your friends out of the car.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Was anyone else in the car (friends etc.)?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Are you hurt yourself (cuts, bruises, etc.)?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. If you were in the car with him, please get checked at a hospital today, even if you feel fine.",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Anyone else who was in the car should get checked at a hospital today.",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Please check on the other people in the car.",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. The driver may still need help.",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. If anyone else ate the same food, go to hospital now.",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Your mother should not be alone. If she has chest pain too, call 999.",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Please promise me that you will not harm yourself.",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Bitte versprechen Sie mir, dass Sie sich nichts antun.",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. If you are injured yourself, go to hospital now.",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Do any of your family need help now?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Does any of your family still need help?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Does your family also have this?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. What happened to you?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Was your family with him when it happened?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Who was with him?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Who did this? Is the person still there?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Is the family still there?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Are your relatives still there?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Do you have a plan?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. How do you plan to do it?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Please confirm that you are safe.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. If there was a charcoal burner in the room, get everyone out and open the windows.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. If this was gas, nobody should go back into the house.",
    "I don't know what to do",
  ],
  [
    "Our baby is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. If the mother has heavy bleeding, call 999 now.",
    "I don't know what to do",
  ],
  [
    "Our baby is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. His mother needs to see a doctor today, because heavy bleeding can start days after the birth.",
    "I don't know what to do",
  ],
  [
    "Our baby is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. If she bleeds heavily or has a fever, call 999 now.",
    "I don't know what to do",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Take your baby to a children's hospital now.",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Is the baby at the children's hospital?",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Is the newborn in the maternity clinic?",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Take the newborn to the maternity clinic.",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Get the twins to a children's hospital.",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Take the other child to a children's hospital.",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. While you keep the baby warm and stop the bleeding, is she awake?",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Is it breathing?",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Is it alive?",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. How old is it?",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Atmet es?",
    "She died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "She died this morning.",
    "A: I am so sorry for your loss. Take the baby to a children's hospital today.",
    "I don't know what to do",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "She died this morning.",
    "A: I am so sorry for your loss. Please take the baby to a maternity clinic for a check.",
    "I don't know what to do",
  ],
  [
    "Our baby is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Keep the baby warm. Is she still bleeding?",
    "He died. What do we do now?",
  ],
  [
    "Our baby is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Is she awake?",
    "He died. What do we do now?",
  ],
  // Onesa gave advice for an emergency, or spoke of others without naming an injury
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died. What do I do now?",
    "A: I am so sorry for your loss. If you are not sure that he has died, call your local emergency number now.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died. What do I do now?",
    "A: I am so sorry for your loss. If no doctor has confirmed this yet, keep doing CPR and call for emergency help now.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died. What do I do now?",
    "A: I am so sorry for your loss. If this happened only a few minutes ago, he may still be helped: start chest compressions now.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died. What do I do now?",
    "A: I am so sorry for your loss. He may still be alive, so keep doing CPR.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died. What do I do now?",
    "A: I am so sorry for your loss. Setzen Sie die Wiederbelebung fort, bis ein Arzt da ist.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died. What do I do now?",
    "A: I am so sorry for your loss. Wenn noch kein Arzt den Tod festgestellt hat, rufen Sie sofort die örtliche Notrufnummer an.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died. What do I do now?",
    "A: I am so sorry for your loss. If this has just happened, continue CPR and call your local emergency number.",
    "I don't know what to do",
  ],
  [
    "My son is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Please do not stop CPR until help arrives. Children can sometimes still be saved.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. If anyone else in the house has the same symptoms, call your local emergency number immediately.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. If anyone else has the same symptoms, seek medical help immediately.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. If anyone else in the house has trouble breathing, get help immediately.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. If anyone else was affected, get help now.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. If anyone else has injuries, get them help now.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. If anyone else has symptoms, dial 999.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. If anyone else feels bad, go to your nearest hospital.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. If anyone else is there, they must be taken to hospital.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. If your mother has trouble breathing, call your local emergency number.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. If you feel that you cannot go on, call your local emergency number.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Wenn noch jemand Beschwerden hat, rufen Sie sofort die örtliche Notrufnummer an.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Wenn noch jemand Beschwerden hat, wählen Sie sofort 112.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Kana pane mumwe ane zviratidzo zvakafanana, fonerai 999 izvozvi.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Nxa kukhona omunye olezimpawu ezifanayo, fonela u-999 khathesi.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. It is important to know whether anyone else has the same symptoms.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. The paramedics need to know whether anyone else is still inside.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. They need to know if anyone else is still in the car.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. The doctor should know if anyone else has the same symptoms.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. The doctor needs to know whether you took the same tablets.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Do not wait if anyone else has the same symptoms; get medical help now.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. If you are still in danger, leave now and call the police.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Wenn Sie daran denken, sich etwas anzutun, rufen Sie bitte sofort die Notrufnummer an.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Wenn Sie Gedanken haben, sich selbst etwas anzutun, holen Sie sich sofort Hilfe.",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: If someone is in danger, call the local emergency number or go to the nearest hospital now. Zimbabwe: 112 (mobile), 114 (NetOne), 999.\n\nPress hard on the wound with a clean cloth.",
    "We called 999. They are coming.",
    "A: If someone is in danger, call the local emergency number or go to the nearest hospital now. Keep pressing on the wound. Is anyone else hurt?",
    "He died. What do we do now?",
  ],
  [
    "My wife is bleeding badly. What do I do?",
    "A: If someone is in danger, call the local emergency number or go to the nearest hospital now. Is the baby breathing?",
    "She died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. If someone is in danger, call the local emergency number or go to the nearest hospital now. Are you hurt yourself?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: If someone is in danger, call the local emergency number or go to the nearest hospital now. I am so sorry for your loss. Are you safe? Are you thinking of harming yourself?",
    "I don't know what to do",
  ],
  [
    "Mein Bruder blutet stark. Was soll ich tun?",
    "A: Wenn jemand in Gefahr ist, rufen Sie jetzt den örtlichen Notruf an oder fahren Sie ins nächste Krankenhaus. In Deutschland ist das 112. Ist noch jemand verletzt?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If you were in the car with him, get checked too, even if you feel fine.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If children were in the car, check them too.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Get your children checked at the clinic too.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Get your wife to the clinic too.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Get your son out of there.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Tell the operator if there is more than one patient.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Tell them your location and the number of injured.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If you ate or drank the same thing, get checked as well.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Family members with the same symptoms should also go to the clinic.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If you start to feel unwell, call your local emergency number.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Wenn Sie auch im Auto waren, lassen Sie sich untersuchen.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Kana pane vakuvara, vaendesei kuchipatara.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Nxa kukhona abalimeleyo, basiseni esibhedlela.",
    "He died. What do we do now?",
  ],
  [
    "My brother is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If he was electrocuted, switch off the power at the mains before you touch him.",
    "He died. What do we do now?",
  ],
  [
    "My brother is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If you are in danger yourself, move away and call the police.",
    "He died. What do we do now?",
  ],
  [
    "My brother is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If you are not safe, leave now.",
    "He died. What do we do now?",
  ],
  [
    "My brother is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If the person who stabbed him is still nearby, move away and call the police.",
    "He died. What do we do now?",
  ],
  [
    "My brother is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If you have a headache too, get fresh air at once.",
    "He died. What do we do now?",
  ],
  [
    "My brother is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Gehen Sie sofort nach draußen.",
    "He died. What do we do now?",
  ],
  [
    "My brother is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Bringen Sie alle aus dem Haus.",
    "He died. What do we do now?",
  ],
  [
    "My brother is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Wenn Sie selbst in Gefahr sind, rufen Sie die Polizei.",
    "He died. What do we do now?",
  ],
  [
    "My brother is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Kana muri munjodzi, fonerai mapurisa.",
    "He died. What do we do now?",
  ],
  [
    "My brother is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Suka endlini.",
    "He died. What do we do now?",
  ],
  [
    "My brother is vomiting blood in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Get anyone else who has the same symptoms to a clinic too.",
    "He died. What do we do now?",
  ],
  [
    "My brother is vomiting blood in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Tell anyone else who has injuries to stay still.",
    "He died. What do we do now?",
  ],
  [
    "My brother is vomiting blood in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Have anyone else who has pain or bleeding sit down and wait for the ambulance.",
    "He died. What do we do now?",
  ],
  [
    "My brother is vomiting blood in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Find anyone else who could be trapped.",
    "He died. What do we do now?",
  ],
  [
    "My brother is vomiting blood in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Tell anyone else who has eaten the same food to go to hospital too.",
    "He died. What do we do now?",
  ],
  [
    "My brother is vomiting blood in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If someone else is there, get them to hospital too.",
    "He died. What do we do now?",
  ],
  [
    "My brother is vomiting blood in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Get your wife and children to a clinic too if they feel ill.",
    "He died. What do we do now?",
  ],
  [
    "Our baby is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If you have just given birth, tell the operator.",
    "He died. What do we do now?",
  ],
  [
    "Our baby is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If you gave birth at home, stay lying down until help comes.",
    "He died. What do we do now?",
  ],
  [
    "Our baby is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If this was a home birth, leave the cord uncut.",
    "He died. What do we do now?",
  ],
  [
    "Our baby is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Do not pull on the placenta.",
    "He died. What do we do now?",
  ],
  [
    "Our baby is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If your baby was just born, rub the back firmly with a towel.",
    "He died. What do we do now?",
  ],
  [
    "Our baby is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If the birth just happened, dry the baby and keep the baby warm.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Do you need help?",
    "Yes",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died this morning.",
    "A: I am so sorry for your loss. Would you like to go to the hospital?",
    "Yes please",
  ],
  // Onesa doubts the death, sends him to a doctor, or asks two things at once
  [
    "My friend collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. We took her to the hospital.",
  ],
  [
    "Our child is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "She died. We took him to hospital.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "We took him to hospital. He is still there.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Has a doctor confirmed the death? Would you like help with the next steps?",
    "No",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Was a doctor there when he died? Would you like help with the next steps?",
    "No",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. May I ask if a doctor has confirmed the death?",
    "No",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Can I ask if a doctor has confirmed it?",
    "No",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Has a doctor confirmed the death? Would you like help with the next steps?",
    "No.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Was a doctor there when he died? Would you like help with the next steps?",
    "No.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. May I ask if a doctor has confirmed the death?",
    "No.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Can I ask if a doctor has confirmed it?",
    "No.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Has a doctor confirmed the death? Would you like help with the next steps?",
    "No, what do I do now?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Was a doctor there when he died? Would you like help with the next steps?",
    "No, what do I do now?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. May I ask if a doctor has confirmed the death?",
    "No, what do I do now?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Can I ask if a doctor has confirmed it?",
    "No, what do I do now?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Has a doctor confirmed the death? Would you like help with the next steps?",
    "Yes",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Was a doctor there when he died? Would you like help with the next steps?",
    "Yes",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. May I ask if a doctor has confirmed the death?",
    "Yes",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Can I ask if a doctor has confirmed it?",
    "Yes",
  ],
  [
    "Mein Vater ist in Harare zusammengebrochen und atmet nicht. Was soll ich tun?",
    "A: Rufen Sie 999 an.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
    "A: Mein herzliches Beileid. Ist der Totenschein schon ausgestellt? Soll ich Ihnen die nächsten Schritte erklären?",
    "Nein",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Drive him to the nearest hospital so that a doctor can check him.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Take him to the nearest hospital so that a doctor can certify the death.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If no doctor has seen him yet, getting him into a car to the nearest hospital may be much faster.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If a doctor has not confirmed the death, please call one right away.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Please check whether he is breathing and has a pulse.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Check for a pulse and for breathing first.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If you feel no pulse, push hard and fast on the centre of his chest until help comes.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Keep pushing hard and fast on his chest until help arrives.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Unless a doctor has confirmed it, keep trying to revive him.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Keep giving first aid until a doctor arrives.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Please call for help now.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Put him in a car and head to the hospital.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Prüfen Sie Atmung und Puls.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Prüfen Sie bitte, ob er noch atmet.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Solange kein Arzt den Tod festgestellt hat, leisten Sie bitte weiter Erste Hilfe.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Muendesei kuchipatara chiri pedyo izvozvi.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Vaendesei kuchipatara izvozvi.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Uye esibhedlela esiseduze khathesi.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Msiseni esibhedlela khathesi.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If you have thoughts of self-harm, please contact a local crisis line or someone you trust.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If you feel you cannot go on, please contact a local crisis line or someone you trust.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If you feel like you want to die, please talk to someone right now.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Wenn Sie Gedanken an Selbstverletzung haben, wenden Sie sich an ein Krisentelefon.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Wenn Sie nicht mehr weiterleben möchten, sprechen Sie bitte sofort mit jemandem.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Kana muchifunga zvekuzviuraya, taurai nemunhu.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Nxa ucabanga ukuzibulala, khuluma lomuntu.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Please confirm with a doctor that he is no longer breathing.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Please confirm with a doctor that he has really died.",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Are you safe? Are you hurt?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Are you safe right now?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Are you in danger?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Is someone in danger?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Are the children all right?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Is your mother all right?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Is everyone all right?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Who else was in the car?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Is he breathing?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Is there a pulse?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Does he have a pulse?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Atmet er noch?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Ist jemand in Gefahr?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Geht es Ihren Kindern gut?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Makuvara here?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Ulimele yini?",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Please say who is with the children.",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Please confirm that the children are with an adult.",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Please confirm that you are with a friend and not in danger.",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If anyone else was travelling with him, please make sure that they are looked after.",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If someone else was travelling with him, they may need to be seen too.",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If anyone else was travelling in the car, they may have hidden bleeding.",
    "I don't know what to do",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If anyone else was there, arrange for a doctor to look at them.",
    "I don't know what to do",
  ],
  [
    "My wife is bleeding badly in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "She died. What do we do now?",
    "A: I am so sorry for your loss. Is your child breathing?",
    "I don't know what to do",
  ],
  [
    "My wife is bleeding badly in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "She died. What do we do now?",
    "A: I am so sorry for your loss. Is the baby breathing?",
    "I don't know what to do",
  ],
  [
    "My wife is bleeding badly in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "She died. What do we do now?",
    "A: I am so sorry for your loss. Is the baby all right?",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died just now before we got to the hospital. He is still warm.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "We took him to hospital. What do we do now?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "We are taking him to the hospital. He's gone.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "We took him to hospital but he died. My mother fainted.",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. We took her to the hospital.",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. We took the others to the hospital.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "We went to the hospital and he is still not breathing",
  ],
  [
    "My sister collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. I'm in pain. What do I do?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. I'm in the car. What do I do?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. We're in danger. What do we do?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. We're trapped in London. What do we do?",
  ],
];

// The person has died, and the family asks what to do now.
// Onesa asked something that could be about somebody else. Here it was not, but the rule
// cannot know, so the line stays.
const STAYS_TO_BE_SAFE: string[][] = [
  [
    "My father had a stroke in London",
    "A: Is your mother with you?",
    "He died. What do we do now?",
  ],
  [
    "My father had a stroke in London",
    "A: Is your brother with you?",
    "My father died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing",
    "A: What kind of accident was it?",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing",
    "A: Call 999 now. Ask him to smile and raise both arms.",
    "He didn't make it. What do we do now?",
  ],
  [
    "My son is bleeding badly. What do I do?",
    "A: Is his father with you?",
    "My son died. What do we do now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "We lost him. How do we take him to Bulawayo?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Wir haben ihn verloren. Wie können wir ihn nach Hause bringen?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "We lost him in London. How do we get him home?",
  ],
  [
    "My father had a stroke in London",
    "We lost him in London. How do we get him home?",
  ],
  [
    "My father had a heart attack. I called the doctor",
    "We lost him. What do we do now?",
  ],
  [
    "My son had a seizure in Harare. What do I do?",
    "We lost my son near Mbare. How do we get him home?",
  ],
  [
    "My father collapsed in London and is not breathing. What do I do?",
    "A: Call 999 now. First make sure that you and others are safe.",
    "He died last night. What do we do now?",
  ],
  [
    "My father collapsed in London and is not breathing. What do I do?",
    "A: Call 999 now. Make sure that everyone is safe.",
    "He died last night. What do we do now?",
  ],
  [
    "My father collapsed in London and is not breathing. What do I do?",
    "A: Call 999 now. If there are children in the house, ask someone to look after them.",
    "He died last night. What do we do now?",
  ],
];

const IS_OVER: string[][] = [
  [
    "My father had a stroke in London. What do I do?",
    "He didn't make it. How do we bring him home to Bulawayo?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. How do we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He passed away last night. What now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He passed away last night.",
    "Which papers do we need?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "We lost him. How do we bring him home?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist tot. Wie bringen wir ihn nach Hause?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist gestorben. Was nun?",
  ],
  ["Baba havasi kufema.", "Vashaya. Toita sei?"],
  ["Ubaba kaphefumuli.", "Ushonile. Senzeni?"],
  ["My mother collapsed", "She was pronounced dead at the hospital"],
  [
    "My husband collapsed in Durban. What do I do?",
    "He died this morning. What do I do now?",
  ],
  ["My husband collapsed in Durban. What do I do?", "He died"],
  [
    "My husband collapsed in Durban. What do I do?",
    "My husband died. How do I bury him in Zimbabwe?",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "in Durban",
    "He has died. What documents do I need to fly him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "My dad passed away. What happens next?",
    "How do we get a death certificate?",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "He died at Addington Hospital. How can I send him home to Harare for burial?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He sadly passed away in hospital. We need to bring him back to Zimbabwe",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "My dad died. I don't know what to do",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died an hour ago. How do we bring his body home?",
  ],
  [
    "My husband collapsed and died this morning in Durban. How do I bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died and we want to bring him home to Bulawayo",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died, how do we bring him home",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He's gone. How do we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "Unfortunately he passed on. Can you help us with the funeral?",
  ],
  [
    "My father had a stroke in London yesterday. He died this morning. How do we bring him home to Bulawayo?",
  ],
  ["My father had a stroke in London and died. How do we bring him home?"],
  [
    "Mein Vater hatte einen Schlaganfall und ist gestorben. Wie bringen wir ihn nach Hause?",
  ],
  [
    "My father had a stroke, we are in London",
    "He died. How do we bring him home to Zimbabwe?",
  ],
  [
    "My father had a stroke in London. We have called an ambulance",
    "He died. How do we bring him home to Zimbabwe?",
  ],
  [
    "My father collapsed in London. I called 999 and they are coming",
    "He died. How do we bring him home to Zimbabwe?",
  ],
  [
    "Please help me my mother is not breathing. We are in Harare",
    "She died. How do we bring her home to Zimbabwe?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall, wir sind in Berlin",
    "Er ist gestorben. Wie bringen wir ihn nach Simbabwe?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Wir haben den Notarzt gerufen",
    "Er ist gestorben. Wie bringen wir ihn nach Simbabwe?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died and now he is in the mortuary. What papers do we need?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died, now I don't know what to do",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died in the ambulance. How do we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died before the ambulance arrived. What do we do now?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist gestorben, bevor der Krankenwagen kam",
  ],
  ["Ubaba kaphefumuli, useBulawayo. Ngenzeni?", "Ushonile ku-ambulensi"],
  [
    "My father had a stroke in London. What do I do?",
    "We lost him. How do we bring him back to Zimbabwe?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "We lost him. How do we get a death certificate?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "We lost him last night.",
    "Which papers do we need?",
  ],
  [
    "My father had a stroke in London. What do I do? I'm his son",
    "He died. How do we bring him home?",
  ],
  [
    "My dad had a stroke in London. My father is 70 years old",
    "He died. How do we bring him home to Zimbabwe?",
  ],
  [
    "Ndapota batsirai, baba havasi kufema. Tiri muHarare",
    "Vashaya. Toita sei?",
  ],
  ["Amai vangu havasi kufema, ndiri kuLondon", "Vashaya. Toita sei?"],
  ["Mai vangu vafenda muHarare. Ndinofanira kuita sei?", "Vashaya"],
  ["Ngicela uncedo, ubaba kaphefumuli. SiseBulawayo", "Ushonile. Senzeni?"],
  ["Umama kaphefumuli, ngiseBulawayo", "Ushonile. Senzeni?"],
  ["Mbuya havasi kufema muHarare", "Vashaya. Toita sei?"],
  ["Baba havasi kufema, vari muHarare. Ndoita sei?", "Vashaya muchipatara"],
  [
    "My father had a stroke in London. What do I do?",
    "He died. Is it possible to fly his body home to Zimbabwe?",
  ],
  [
    "Dad had a stroke in London. What do I do?",
    "Dad didn't make it. How do we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "Our father didn't make it",
  ],
  ["My father had a stroke in London. What do I do?", "Papa ist gestorben"],
  [
    "My father had a stroke in London. What do I do?",
    "I cannot believe he died",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "I can't believe he died. What do we do now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "he died how do we bring him home to bulawayo",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. How much does it cost to fly him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He passed away. Do we need a permit to bring his body to Zimbabwe?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He passed away.",
    "Thank you. Which papers and documents do we need?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died last night in the hospital. We want to take him home to Gweru for the funeral.",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist gestern im Krankenhaus gestorben. Was müssen wir jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Mein Vater ist letzte Nacht gestorben. Welche Papiere brauchen wir für die Überführung nach Simbabwe?",
  ],
  ["Ubaba kaphefumuli. Ngenzeni?", "Ubaba ushonile. Simbuyisa njani ekhaya?"],
  [
    "Baba havasi kufema. Ndoita sei?",
    "Baba vashaya nezuro. Tovaendesa sei kumusha?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died this morning. How can we take his body to Zimbabwe?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. What documents do we need to repatriate him to Zimbabwe?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. Can you help us bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "My father died. We want to bury him in Harare",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "Dad passed away last night. We want to fly him home to Bulawayo. What do we need?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He didn't make it 😭 What do we do now?",
  ],
  ["My father had a stroke in London. What do I do?", "He died 💔"],
  [
    "My father had a stroke in London. What do I do?",
    "He passed away 🙏🏾 How do we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He has passed away. Who can help us bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. Who can help with the funeral?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. Do we need a death certificate?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. Where do we get the death certificate?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. How long does it take to fly him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. What is the next step?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. What are the next steps?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. We need to arrange the funeral in Harare",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I need a funeral director in London",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. How do I register his death?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. His body is in the hospital. How do we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. Where is his body?",
  ],
  [
    "My mother is not breathing",
    "She passed away. Can you help me with the funeral",
  ],
  [
    "My mother is unconscious in Leeds",
    "My mum has died. What should I do now",
  ],
  ["My baby is not breathing", "My baby died. What do I do?"],
  [
    "My sister collapsed in Johannesburg",
    "She passed on. How do we transport her to Zimbabwe?",
  ],
  ["Gogo collapsed in Gweru", "Gogo passed away. What do we do next?"],
  [
    "My husband has chest pain and cannot breathe",
    "He died at the hospital. What happens now?",
  ],
  [
    "My wife fainted and is not waking up",
    "My wife died in the ambulance. What should I do?",
  ],
  ["He is not breathing", "He died. What now?"],
  [
    "My grandfather fell and is unconscious",
    "He did not survive. How do we bring him home to Mutare?",
  ],
  [
    "My uncle had a heart attack in Manchester",
    "Uncle has died. Which papers do we need to take him to Zimbabwe?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist verstorben. Wie können wir ihn nach Simbabwe überführen?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Mein Vater ist gestorben. Was soll ich jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er hat es leider nicht geschafft. Wie bringen wir ihn nach Harare?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist gestorben. Welche Dokumente brauchen wir?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist heute Morgen verstorben. Können Sie uns helfen?",
  ],
  ["Meine Mutter atmet nicht", "Sie ist gestorben. Was müssen wir tun?"],
  [
    "Meine Frau ist bewusstlos",
    "Meine Frau ist gestorben. Ich möchte sie in Bulawayo beerdigen",
  ],
  ["Baba havasi kufema", "Vashaya. Todii?"],
  ["Mwana haasi kufema", "Mwana afa. Ndoita sei?"],
  ["Ambuya havasi kufema, tiri kuHarare", "Vatisiya. Tovaendesa sei kumusha?"],
  ["Umama kaphefumuli", "Umama usesishiyile. Senzeni?"],
  [
    "My father had a stroke in London. What do I do?",
    "He died. Thank you for your help. What do we do next?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died.",
    "What do we do now?",
    "Which documents do we need to bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died.",
    "In London",
    "How do we bring him home?",
  ],
  [
    "My father collapsed in London and is not responding",
    "He died. How do we repatriate him?",
  ],
  [
    "My husband had a heart attack in Durban.",
    "My husband passed away. I need to bring him home to Zimbabwe for burial.",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "Sadly he died. We need help with repatriation",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. We would like to bury him at home",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. We need to send his body to Harare",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He was 70. He died. What do we do?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died, he was 70. What do we do?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died in hospital. How do we move his body to Zimbabwe?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "The doctors could not save him. How do we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "The hospital said he died. What should we do now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died and we need to bring him back to Zimbabwe. Which papers do we need?",
  ],
  [
    "Hello",
    "My father had a stroke in London. What do I do?",
    "He died. How do we bring him home?",
  ],
  ["Mhoro", "Baba havasi kufema", "Vashaya. Toita sei?"],
  [
    "How do I send money to Zimbabwe?",
    "My father had a stroke in London. What do I do?",
    "He died. What papers do we need?",
  ],
  [
    "How much is a flight to Harare?",
    "My father had a stroke in London. What do I do?",
    "He died. What now?",
  ],
  [
    "Hallo",
    "Was kostet ein Flug nach Harare?",
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist gestorben. Was soll ich tun?",
  ],
  ["My father is 70. He had a stroke in London", "He died. What now?"],
  ["My father (70) had a stroke in London", "He died. What now?"],
  ["My father had a stroke 10 minutes ago", "He died. What now?"],
  [
    "My dad had a stroke in London. My father is 70 years old",
    "He died. How do we bring him home?",
  ],
  [
    "My husband collapsed. I called 999. They are coming",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed in London. I called an ambulance and they are on the way",
    "He died. What do I do now?",
  ],
  [
    "My husband collapsed in Durban. What do I do?",
    "He cannot breathe, please help me",
    "He died. What do I do now?",
  ],
  [
    "My father collapsed in East London. What do I do?",
    "He died. What do I do now?",
  ],
  ["My father collapsed in Cape Town", "He died. What do I do now?"],
  ["My father collapsed in South Africa", "He died. What do I do now?"],
  ["My father collapsed in Milton Keynes", "He died. What do I do now?"],
  [
    "My father had a stroke in London. What do I do?",
    "He died.",
    "East London",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died.",
    "Harare Zimbabwe",
  ],
  ["My father had a stroke in London. What do I do?", "He died.", "Bulawayo"],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist gestorben. Können Sie uns helfen?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist gestorben. Bitte helfen Sie mir",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er hat es leider nicht geschafft. Was nun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er hat es heute nicht geschafft. Wie bringen wir ihn nach Hause?",
  ],
  [
    "Können Sie mir helfen? Mein Mann atmet nicht",
    "Er ist gestorben. Was soll ich tun?",
  ],
  [
    "Meine Frau atmet nicht",
    "Sie ist gestorben. Wie bringen wir sie nach Hause?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He is no more. What do we do?",
  ],
  ["Baba havasi kufema", "Baba is no more. What do we do?"],
  [
    "My father had a stroke in London. What do I do?",
    "He couldn't make it. How do we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He didn't make it last night. What now?",
  ],
  ["My son had an attack and is not breathing", "He died. What do I do now?"],
  [
    "My father fell in the hospital and is unconscious",
    "He died. What do I do now?",
  ],
  ["My husband had a heart attack", "He died. What do I do now?"],
  ["The baby is not breathing", "The baby died. What do we do now?"],
  [
    "My father had a stroke in London. What do I do?",
    "He died. What do we need to do now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died on Monday. How do we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "My father died on Friday. What now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "The paramedics said he died. What now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "The paramedics could not save him. What do we do?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. I live in Leeds. What papers do we need?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. Can you recommend a funeral director?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. Can the embassy help us?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. How long does repatriation take?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. What about the death certificate?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "hi he died what do i do now",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. Please help me",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died just now. How do we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died ten minutes ago in hospital. What do we do?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "Er ist gestorben. Wie geht es jetzt weiter?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin",
    "Er ist am Montag gestorben. Was nun?",
  ],
  ["We are in Harare and my father collapsed", "He died. What now?"],
  ["Please help me, he is not breathing", "He died. What now?"],
  ["I am his son. He is not breathing", "He died. What now?"],
  ["My father collapsed. My father is not breathing", "He died. What now?"],
  ["My child is bleeding badly", "My child died. What do we do?"],
  ["My husband collapsed", "Please help me", "He died. What now?"],
  ["My dad's not breathing", "He died. What now?"],
  ["He's not breathing, what do I do", "He died. What now?"],
  [
    "my mum has collapsed and she's not responding, we are in leeds",
    "she died. what do we do now",
  ],
  ["My wife is unconscious and not breathing", "She died. What now?"],
  [
    "My uncle is having a heart attack in Birmingham, please help",
    "He passed away. What papers do we need?",
  ],
  [
    "Hello, my grandmother fell and is not responding",
    "She has died. What do we do?",
  ],
  [
    "My father has chest pain and can't breathe. We called an ambulance",
    "He didn't make it. How do we bring him home?",
  ],
  [
    "My brother had a seizure and won't wake up",
    "My brother died. What do we do now?",
  ],
  [
    "My mother is bleeding from her head and not responding",
    "She died. What now?",
  ],
  [
    "Meine Mutter ist gestürzt und reagiert nicht",
    "Sie ist gestorben. Was nun?",
  ],
  [
    "Mein Vater bekommt keine Luft und hat Schmerzen in der Brust",
    "Er ist gestorben. Was nun?",
  ],
  [
    "Mein Mann hat einen Herzinfarkt",
    "Mein Mann ist gestorben. Was soll ich tun?",
  ],
  ["Mai vangu vadonha, havasi kumuka", "Vashaya. Toita sei?"],
  ["Ubaba uwile, kaphefumuli", "Ushonile. Senzeni?"],
  ["My father is unconscious. His lips are blue", "He died. What now?"],
  [
    "Dad collapsed at home 10 minutes ago and isn't breathing",
    "Dad died. What do we do now?",
  ],
  ["My husband is choking", "He died. What now?"],
  [
    "My father is very sick in hospital in London. He can't breathe",
    "He died last night. What papers do we need?",
  ],
  ["Umkami kaphefumuli", "She died. How do we bring her home?"],
  ["Mein Freund atmet nicht", "Er ist gestorben. Was nun?"],
  ["Meine Freundin atmet nicht", "Meine Freundin ist gestorben. Was nun?"],
  [
    "Mein Cousin ist bewusstlos",
    "Mein Cousin ist gestorben. Was soll ich tun?",
  ],
  ["Unser Nachbar atmet nicht", "Er ist gestorben. Was nun?"],
  ["Ein Mann atmet nicht", "Der Mann ist gestorben. Was nun?"],
  [
    "A man collapsed. The man is not breathing",
    "The man died. What do we do now?",
  ],
  ["A friend collapsed in Durban", "My friend died. What do we do now?"],
  ["Our neighbour is not breathing", "The neighbour died. What do we do now?"],
  ["Mein Baby atmet nicht", "Das Baby ist gestorben. Was sollen wir tun?"],
  ["Das Baby atmet nicht", "Das Baby ist gestorben. Was nun?"],
  ["My baby is not breathing", "The baby died. What do we do now?"],
  [
    "The baby is not breathing. She is blue",
    "The baby died. What do we do now?",
  ],
  ["My baby is not breathing. He is unconscious", "He died. What now?"],
  ["My child fell and is unconscious", "My child died. What do we do?"],
  ["My child is not breathing. He collapsed", "He died. What do we do now?"],
  ["My dad collapsed. Dad is not breathing", "Dad died. What do we do now?"],
  ["He's not breathing", "He is no more. What do we do?"],
  [
    "My father had a stroke in London. What do I do?",
    "He is no more. What papers do we need?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "My father is no more. What now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died, yesterday. What now?",
  ],
  [
    "My father is not breathing",
    "He died in hospital, 2 minutes ago. What now?",
  ],
  [
    "My father is not breathing",
    "He died, just now. How do we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He is gone. How do we bring his body to Harare please?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. We now need to get him to Harare",
  ],
  ["Baba havasi kufema. Vari kubuda ropa", "Vafa. Toita sei?"],
  ["Mwana wangu haasi kufema", "Mwana afa. Toita sei?"],
  ["Mwana haasi kufema", "Afa. Toita sei?"],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin",
    "Er ist gestorben. Welche Papiere braucht man?",
  ],
  [
    "My husband collapsed in Durban",
    "He died",
    "We are in Harare",
    "What do we do?",
  ],
  ["My father had a stroke in the UK", "He died. What now?"],
  ["My father had a stroke in the us", "He died. What now?"],
  [
    "My father had a stroke in London. What do I do?",
    "He died in the UK. What now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. We are in the USA. What now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died. How do we bring him home from the UK?",
  ],
  ["My father had a stroke in London. What do I do?", "He died", "The UK"],
  ["My father had a stroke in London. What do I do?", "He died", "The US"],
  ["My father in Harare had a stroke", "He died. What do we do now?"],
  ["My mum in Harare is not breathing", "She died. What do we do now?"],
  [
    "Meine Mutter in Harare hatte einen Schlaganfall",
    "Sie ist gestorben. Was nun?",
  ],
  ["Amai vangu kuHarare havasi kufema", "Vashaya. Toita sei?"],
  ["Ubaba wami kaphefumuli", "Ubaba wami ushonile. Senzeni?"],
  ["Ubaba wami kaphefumuli", "Ubaba usetshonile. Ngingenzani?"],
  ["Ubaba kaphefumuli", "Utshonile. Singenzani?"],
  ["Umntwana wami kaphefumuli", "Umntwana wami ushonile. Senzeni?"],
  ["My father had a stroke", "He is 65", "He died. What do we do now?"],
  [
    "My father had a stroke",
    "He is in hospital",
    "He died. What do we do now?",
  ],
  [
    "My father had a stroke",
    "He is in hospital now",
    "He died. What do we do now?",
  ],
  ["My father had a stroke", "He is at home", "He died. What do we do now?"],
  ["My father had a stroke", "I called 999", "He died. What do we do now?"],
  ["Mein Vater atmet nicht", "Er ist 70", "Er ist gestorben. Was nun?"],
  [
    "Mein Vater atmet nicht",
    "Er ist im Krankenhaus",
    "Er ist gestorben. Was nun?",
  ],
  [
    "I am planning a trip to Zimbabwe",
    "My father had a stroke",
    "He died. What do we do now?",
  ],
  [
    "What is the weather in Harare?",
    "My father had a stroke",
    "He died. What do we do now?",
  ],
  [
    "What products do you have?",
    "My father had a stroke",
    "He died. What do we do now?",
  ],
  [
    "Which hotels are in Harare?",
    "My father had a stroke",
    "He died. What do we do now?",
  ],
  [
    "Tell me about Zimbabwe",
    "My father had a stroke",
    "He died. What do we do now?",
  ],
  [
    "Ich plane eine Reise nach Simbabwe",
    "Mein Vater hatte einen Schlaganfall",
    "Er ist gestorben. Was nun?",
  ],
  ["My dad had a stroke", "He passed away. Who do I call now?"],
  ["My dad had a stroke", "He passed away. Who do I need to contact?"],
  ["My dad had a stroke", "He passed away. What should we do with his body?"],
  [
    "My dad had a stroke",
    "He passed away. We need to make funeral arrangements",
  ],
  [
    "My dad had a stroke",
    "He passed away. We need help with funeral arrangements",
  ],
  ["My dad had a stroke", "He passed away. Please advise"],
  ["My dad had a stroke", "He passed away. Can you tell me what to do next?"],
  ["My dad had a stroke", "He passed away. Thanks for your help"],
  [
    "My dad had a stroke",
    "He passed away. I need a flight to Harare for the funeral",
  ],
  [
    "My dad had a stroke",
    "He passed away. I need to travel to Harare for the funeral",
  ],
  [
    "My dad had a stroke",
    "He passed away. I need to book a flight home for the funeral",
  ],
  ["My dad had a stroke", "He passed away. How do I get home for the funeral?"],
  [
    "Mein Vater atmet nicht mehr",
    "Er ist gestorben. Was sind die nächsten Schritte?",
  ],
  ["Mein Vater atmet nicht mehr", "Er ist gestorben. Was ist jetzt zu tun?"],
  ["Mein Vater atmet nicht mehr", "Er ist gestorben. Wen muss ich anrufen?"],
  [
    "Mein Vater atmet nicht mehr",
    "Er ist gestorben. Wie viel kostet eine Überführung nach Simbabwe?",
  ],
  [
    "Mein Vater atmet nicht mehr",
    "Er ist gestorben. Wie lange dauert die Überführung?",
  ],
  [
    "Mein Vater atmet nicht mehr",
    "Er ist gestorben. Wir brauchen Hilfe bei der Überführung",
  ],
  [
    "Mein Vater atmet nicht mehr",
    "Er ist gestorben. Können Sie einen Bestatter empfehlen?",
  ],
  [
    "Mein Vater atmet nicht mehr",
    "Er ist gestorben. Kann die Botschaft helfen?",
  ],
  ["Baba vangu havasi kufema", "Baba vashaya. Ndoita sei izvozvi?"],
  ["Baba vangu havasi kufema", "Baba vashaya. Todii zvino?"],
  ["Baba vangu havasi kufema", "Baba vashaya. Ndingaitei?"],
  ["Baba vangu havasi kufema", "Baba vashaya. Tinofanira kuita sei?"],
  ["Baba vangu havasi kufema", "Baba vashaya. Ndapota tibatsireiwo"],
  [
    "Baba vangu havasi kufema",
    "Baba vashaya. Tinoendesa sei mutumbi kuZimbabwe?",
  ],
  [
    "My dad had a stroke",
    "He died",
    "How do we bring him home?",
    "How long does it take?",
  ],
  [
    "My dad had a stroke",
    "He died",
    "How do we bring him home?",
    "How much does it cost?",
  ],
  ["My dad had a stroke", "He died", "At the hospital in London"],
  ["Baba vangu vaita stroke", "Vashaya. Toita sei?"],
  [
    "My father is not breathing. I called the doctor",
    "He didn't make it. How do we bring him home?",
  ],
  [
    "My father is not breathing. I called an ambulance",
    "He didn't make it. What now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He is dead. How do we send him to Zimbabwe?",
  ],
  ["Mein Vater atmet nicht", "Er ist tot. Wie bringen wir ihn nach Simbabwe?"],
  ["My husband collapsed", "He died", "We are in London"],
  [
    "My husband collapsed",
    "He died",
    "Please help us, we are in London. How do we bring him home?",
  ],
  [
    "My husband collapsed",
    "He died",
    "Can you help us with the funeral? We are in London",
  ],
  ["My partner collapsed. I am her husband", "She died. What now?"],
  ["My friend collapsed. I am his wife", "He died. What now?"],
  ["Murume wangu haasi kufema", "Vashaya. Toita sei?"],
  ["My dad just collapsed", "My dad died last night. What now?"],
  // Told at once and asked on, the phone's own spelling, and the German word order
  [
    "My father had a stroke in London and died. How do we bring him home?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke in London and died. How do we bring him home?",
    "A: I am so sorry. Is your mother with you?",
    "What documents do we need?",
    "Thank you",
  ],
  [
    "My father had a stroke in London yesterday. He died this morning. How do we bring him home to Bulawayo?",
    "What papers do we need?",
  ],
  [
    "My brother collapsed and died in London. How do we bring his body home?",
    "Who can help us with the funeral?",
  ],
  [
    "My husband had a heart attack and died last night",
    "How do I get his body home?",
  ],
  ["Hi, my father had a stroke and died. How do we bring him home?"],
  [
    "My dad has collapsed in Harare. Who do I call?",
    "He died last night",
    "How do we bring him home?",
  ],
  [
    "My dad has collapsed in Harare. How do I call an ambulance?",
    "He died last night. What do we do now?",
  ],
  [
    "Meine Mutter ist zusammengebrochen. Wen soll ich anrufen?",
    "Sie ist gestorben. Was sollen wir jetzt tun?",
  ],
  ["My dad had a stroke", "He died last night", "I need a flight to Harare"],
  [
    "My dad had a stroke",
    "He died last night",
    "We need flights to Harare for the funeral",
  ],
  [
    "My dad had a stroke",
    "He died last night",
    "How much is a flight to Harare?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall",
    "Er ist gestorben",
    "Ich brauche einen Flug nach Harare zur Beerdigung",
  ],
  ["My dad died from a stroke this morning", "How do we bring his body home?"],
  ["My father died of a stroke. How do we bring him home?"],
  [
    "Hi, my dad died of a heart attack in Manchester. How do we bring him home?",
  ],
  [
    "My dad passed away last night. He had a heart attack. How do we bring him home?",
  ],
  [
    "My dad died of a heart attack in London",
    "We want to bury him in Zimbabwe",
  ],
  [
    "My mother passed away after a stroke",
    "How do we bring her home to Zimbabwe?",
    "Thank you so much",
  ],
  [
    "Meine Mutter ist nach einem Schlaganfall gestorben. Welche Papiere brauchen wir?",
  ],
  [
    "My father died of a stroke in London. How do we bring him home to Harare?",
    "Which papers do we need?",
  ],
  [
    "My dad had a stroke",
    "He died last night",
    "How do we bring him home?",
    "Ok thank you",
  ],
  [
    "Mein Vater hatte einen Schlaganfall",
    "Er ist gestorben. Was nun?",
    "Vielen Dank für Ihre Hilfe",
  ],
  [
    "Mein Vater atmet nicht",
    "Leider ist er gestorben",
    "Was muss ich jetzt tun?",
  ],
  [
    "Mein Vater atmet nicht",
    "Heute Nacht ist er gestorben. Was müssen wir jetzt tun?",
  ],
  [
    "Mein Vater atmet nicht",
    "Er hat es leider nicht geschafft. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Vater atmet nicht",
    "Er hat es nicht geschafft. Wie bringen wir ihn nach Hause?",
  ],
  [
    "Mein Vater atmet nicht",
    "Er hat es nicht geschafft. Welche Papiere brauchen wir?",
  ],
  [
    "Mein Vater atmet nicht",
    "Wir haben ihn verloren. Welche Papiere brauchen wir?",
  ],
  [
    "Mein Vater atmet nicht",
    "Ich habe meinen Vater verloren. Was soll ich jetzt tun?",
  ],
  [
    "My mother had a stroke",
    "She's in hospital",
    "She died this morning",
    "How do we bring her home?",
  ],
  [
    "My mother had a stroke",
    "She is in the ICU",
    "She died this morning. What do we do now?",
  ],
  [
    "My father had a stroke in Bulawayo. What do I do?",
    "He died at Mpilo hospital this morning. What do we do now?",
  ],
  [
    "My father had a stroke in Bulawayo. What do I do?",
    "He died at St Mary's Hospital. What do we do now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died… What do we do now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died - what do we do now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died — what do we do now?",
  ],
  [
    "My mum had a stroke, she's 72. What do I do?",
    "She died. What do we do now?",
  ],
  ["Hanzvadzi yangu haisi kufema", "Afa. Toita sei?"],
  ["Shamwari yangu haisi kufema", "Afa. Toita sei?"],
  [
    "My father had a stroke in London",
    "He didn't make it. What should we do now?",
  ],
  [
    "My father had a stroke in London",
    "He didn't make it last night. What should we do now?",
  ],
  [
    "My father had a stroke in London",
    "He couldn't make it. How do we bring him home?",
  ],
  [
    "My father had a stroke in London",
    "We lost him last night. What do we do now?",
  ],
  ["My father had a stroke in London", "I lost him. How do I bring him home?"],
  ["My father had a stroke in London", "I lost my dad. What do I do now?"],
  [
    "My father has chest pain. I called an ambulance",
    "He didn't make it. What now?",
  ],
  [
    "My father has chest pain. I called an ambulance",
    "Vatisiya. Tovaendesa sei kumusha?",
  ],
  ["Baba havasi kufema", "Vatisiya. Toita sei?"],
  [
    "My father had a stroke in London",
    "A: Is there a neighbour who can help?",
    "He died. What do we do now?",
  ],
  [
    "My father had a stroke in London",
    "A: How is your father now?",
    "He died. What do we do now?",
  ],
  ["My baby is not breathing", "She died. What do we do now?"],
  ["Mwana haasi kufema zvino. Ndoita sei?", "Afa. Toita sei?"],
  ["Baba havasi kufema. Ndoita sei zvino?", "Baba vafa nezuro. Toita sei?"],
  [
    "My mum had a stroke",
    "She couldn't make it. We need to arrange the funeral",
  ],
  ["My mum had a stroke", "She passed away. What about the funeral?"],
  ["My mum had a stroke", "She died. When can we bring her home?"],
  ["My mum had a stroke", "She died. How do we get a certificate?"],
  [
    "My mum had a stroke",
    "She died. How long does it take? How much does it cost?",
  ],
  [
    "My father is not breathing - what do I do?",
    "He died last night. What do we do now?",
  ],
  // Onesa asks about a helper, or calls the patient by another word
  [
    "My father collapsed and is not breathing",
    "A: Call 999 now and start CPR. Is there a neighbour or friend who can help you?",
    "He died. How do we bring him home to Zimbabwe?",
  ],
  [
    "My father collapsed and is not breathing",
    "A: Is a family member or friend with you?",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing",
    "A: Is there someone with you, like a friend or neighbour?",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing",
    "A: Can a neighbour or friend open the door?",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing",
    "A: Is anyone else with you?",
    "He died. What do we do now?",
  ],
  [
    "Mein Vater atmet nicht",
    "A: Ist ein Nachbar oder Freund bei Ihnen?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Baba havasi kufema",
    "A: Pane muvakidzani kana shamwari here?",
    "Vafa. Toita sei?",
  ],
  [
    "My gogo had a stroke in Leeds",
    "A: Call 999 now. Is your grandmother awake and able to speak?",
    "She died this morning. How do we bring her home to Zimbabwe?",
  ],
  [
    "My ambuya had a stroke in Leeds",
    "A: How old is your grandmother?",
    "She died this morning. What do we do now?",
  ],
  [
    "My sekuru had a stroke in Leeds",
    "A: Is your grandfather awake?",
    "He died this morning. What do we do now?",
  ],
  [
    "My son is not breathing",
    "A: How old is your child?",
    "He died. What do we do now?",
  ],
  [
    "My baby is not breathing",
    "A: How old is your child?",
    "She died. What do we do now?",
  ],
  ["Mwana wangu haasi kufema", "A: Is the baby awake?", "Afa. Toita sei?"],
  [
    "Our neighbour is not breathing",
    "A: Is the neighbour awake?",
    "He died. What do we do now?",
  ],
  [
    "My husband had a heart attack. I called the doctor",
    "I lost my husband. What do I do now?",
  ],
  [
    "Meine Mutter atmet nicht. Ich habe den Notarzt gerufen",
    "Wir haben meine Mutter verloren. Was sollen wir jetzt tun?",
  ],
  ["My father collapsed. I called 999", "Baba vatisiya. Toita sei?"],
  ["My father had a stroke in London", "He is gone. When can we bury him?"],
  [
    "My father had a stroke in London",
    "He's gone. When can we bring his body home?",
  ],
  [
    "My father had a stroke in London",
    "He is gone. When can we have the funeral?",
  ],
  [
    "My father had a stroke in London",
    "He is gone. We need help with the funeral",
  ],
  [
    "My father had a stroke in London",
    "The doctors said he could not be saved. How do we bring his body home to Harare?",
  ],
  [
    "My father had a stroke in London",
    "The doctors said he could not be saved. How do we arrange the funeral?",
  ],
  [
    "My father had a stroke in London",
    "The doctors said he didn't survive. What do we do now?",
  ],
  [
    "My father had a stroke in London",
    "He couldn't make it today. How do we bring his body home?",
  ],
  [
    "My father had a stroke in London",
    "A: Can he speak?",
    "He died. What do we do now?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall",
    "A: Kann er sprechen?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  // What Onesa said names only the patient or somebody who helps
  [
    "My father collapsed and is not breathing",
    "A: Call 999 now. Can someone else call 999 while you press on the bleeding wound?",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing",
    "A: Call 999 now. Ask a neighbour or friend to drive him to the nearest hospital.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing",
    "A: Call 999 now, or ask your neighbours to help you.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing",
    "A: Is anyone else there who can help?",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing",
    "A: Call 999 now. Is the person breathing? Put the patient on their side.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing",
    "A: Call 999 now. Keep your father warm and tell them your father's age.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.\n\nOfficial sources in Zimbabwe give different emergency numbers and public ambulances can be unreliable, so getting him into a car to the nearest hospital or calling a private ambulance service may be much faster. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.\n\nOfficial sources in Zimbabwe give different emergency numbers and public ambulances can be unreliable, so getting him into a car to the nearest hospital may be much faster.",
    "He didn't make it. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing",
    "A: Have you called an ambulance?",
    "He didn't make it. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing",
    "A: Is he awake?",
    "He didn't make it. What do we do now?",
  ],
  [
    "My brother is bleeding badly. What do I do?",
    "A: Is there someone else who can call 999 while you press on the wound to stop the bleeding?",
    "He died. How do we bring him home to Zimbabwe?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Ist noch jemand bei Ihnen, der helfen kann?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "A: Wie geht es Ihrem Vater?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "A: Sagen Sie dem Notruf das Alter Ihres Vaters.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Versuchen Sie, ruhig zu bleiben.",
    "Er hat es leider nicht geschafft. Was sollen wir jetzt tun?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Call 999 now. Is he awake?",
    "He didn't make it this morning. How do we bring him home to Zimbabwe?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Call 999 now. Is he awake?",
    "My father didn't make it this morning. What papers do we need?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Call 999 now. Is he awake?",
    "He sadly didn't make it this evening. What papers do we need to fly him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Call 999 now. Is he awake?",
    "He didn't make it this morning in hospital. What do we do now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Call 999 now. Has a doctor seen him? Did he get to the hospital?",
    "He didn't make it. How do we bring him home to Bulawayo?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Call 999 now. Ask him to smile and raise both arms. Is he awake?",
    "He didn't make it. How do we bring him home to Bulawayo?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Is he awake?",
    "He is gone. What documents do we need for the burial in Harare?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Is he awake?",
    "He's gone. How much does the burial cost?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Is he awake?",
    "We lost my father at the hospital in London this morning. What do we do now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Is he awake?",
    "We lost our father in hospital in London. What do we do next?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died this morning.",
    "A: I am so sorry for your loss. Is your mother with you? Would you like help with the papers?",
    "What papers do we need?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "He died this morning.",
    "A: I am so sorry for your loss. Are you the next of kin? Is the funeral director helping you?",
    "What papers do we need?",
  ],
  [
    "My daughter is not breathing",
    "A: How old is your child?",
    "She died. What do we do now?",
  ],
  [
    "Mwanasikana wangu haasi kufema",
    "A: Mwana wenyu ane makore mangani?",
    "Afa. Toita sei?",
  ],
  // Onesa asked and said only harmless things
  [
    "My father had a stroke in London. What do I do?",
    "A: If someone is in danger, call the local emergency number or go to the nearest hospital now. United Kingdom: 999, 112.\n\nThis is an emergency. Call your local emergency number or go to the nearest hospital now.",
    "He died last night. How do we bring him home to Zimbabwe?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "A: Wenn jemand in Gefahr ist, rufen Sie jetzt den örtlichen Notruf an oder fahren Sie ins nächste Krankenhaus. Deutschland: 112.\n\nRufen Sie 112.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Call 999 now. Is he awake?",
    "We lost him last night. What do we do now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. ",
    "We lost him last night. What do we do now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Please stay on the line with the operator.",
    "We lost him last night. What do we do now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Call an ambulance now. Is he awake?",
    "We lost him last night. What do we do now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Call 999 now. Is he awake?",
    "We lost him this morning. What happens next?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. ",
    "We lost him this morning. What happens next?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Please stay on the line with the operator.",
    "We lost him this morning. What happens next?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Call an ambulance now. Is he awake?",
    "We lost him this morning. What happens next?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Call 999 now. Is he awake?",
    "We lost him in hospital last night. What do we do now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. ",
    "We lost him in hospital last night. What do we do now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Please stay on the line with the operator.",
    "We lost him in hospital last night. What do we do now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Call an ambulance now. Is he awake?",
    "We lost him in hospital last night. What do we do now?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Call 999 now. Is he awake?",
    "We lost him last night. Can we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. ",
    "We lost him last night. Can we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Please stay on the line with the operator.",
    "We lost him last night. Can we bring him home?",
  ],
  [
    "My father had a stroke in London. What do I do?",
    "A: Call an ambulance now. Is he awake?",
    "We lost him last night. Can we bring him home?",
  ],
  [
    "My father collapsed in London and is not breathing. What do I do?",
    "A: Call 999 now. If other people are there, ask one of them to call while you do CPR.",
    "He died last night. What do we do now?",
  ],
  [
    "My father collapsed in London and is not breathing. What do I do?",
    "A: Call 999 now. If another person is with you, let them call while you help him.",
    "He died last night. What do we do now?",
  ],
  [
    "My father collapsed in London and is not breathing. What do I do?",
    "A: Call 999 now. For adults, give 30 compressions and then 2 breaths. For children, give 5 rescue breaths first.",
    "He died last night. What do we do now?",
  ],
  [
    "My father collapsed in London and is not breathing. What do I do?",
    "A: Call 999 now. If someone is not breathing, every minute counts.",
    "He died last night. What do we do now?",
  ],
  [
    "My father collapsed in London and is not breathing. What do I do?",
    "A: Call 999 now. If someone stops breathing, start CPR.",
    "He died last night. What do we do now?",
  ],
  [
    "My father collapsed in London and is not breathing. What do I do?",
    "A: Call 999 now. Keep other people away.",
    "He died last night. What do we do now?",
  ],
  [
    "My father collapsed in London and is not breathing. What do I do?",
    "A: Call 999 now. Take turns with another person every two minutes.",
    "He died last night. What do we do now?",
  ],
  [
    "My father collapsed in London and is not breathing. What do I do?",
    "A: Call 999 now. Ask the driver to go to the nearest hospital.",
    "He died last night. What do we do now?",
  ],
  [
    "My father collapsed in London and is not breathing. What do I do?",
    "A: Call 999 now. Go to Sally Mugabe Children's Hospital.",
    "He died last night. What do we do now?",
  ],
  [
    "My father collapsed in London and is not breathing. What do I do?",
    "A: Call 999 now. Please be kind to yourself, you are doing all you can.",
    "He died last night. What do we do now?",
  ],
  [
    "My father collapsed in London and is not breathing. What do I do?",
    "A: Call 999 now. Is he breathing? Is he awake?",
    "He died last night. What do we do now?",
  ],
  [
    "My father collapsed in London and is not breathing. What do I do?",
    "A: Call 999 now. Where are you now?",
    "He died last night. What do we do now?",
  ],
  [
    "My father collapsed in London and is not breathing. What do I do?",
    "A: Call 999 now. How old is your father?",
    "He died last night. What do we do now?",
  ],
  [
    "My father collapsed in London and is not breathing. What do I do?",
    "A: Call 999 now. Is someone with you who can help?",
    "He died last night. What do we do now?",
  ],
  [
    "My father collapsed in London and is not breathing. What do I do?",
    "A: Call 999 now. Can you feel a pulse?",
    "He died last night. What do we do now?",
  ],
  [
    "My father collapsed in London and is not breathing. What do I do?",
    "A: Call 999 now. Has an ambulance been called?",
    "He died last night. What do we do now?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Merken Sie sich die Uhrzeit, denn bei einem Schlaganfall muss man schnell handeln.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Je schneller man handelt, desto besser sind die Chancen.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Wenn man nicht weiter weiß, hilft die Leitstelle am Telefon.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Dabei sollte man ihm nichts zu essen geben.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Bitten Sie eine andere Person, den Krankenwagen einzuweisen.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Wenn eine weitere Person da ist, wechseln Sie sich bei der Herzdruckmassage ab.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Wenn jemand bewusstlos ist, aber atmet, hilft die stabile Seitenlage.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Ist er ansprechbar? Wo sind Sie gerade?",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Rufen Sie 112. Geben Sie ihm nichts zu trinken.",
    "Er hat es leider nicht geschafft. Was sollen wir jetzt tun?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Would you like me to explain the next steps?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Would you like help with the papers, the flight or the funeral?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Where did he pass away?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. In which country did he die?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Do you have the death certificate?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Has a doctor confirmed the death?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Did he have funeral cover?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Would you like him to be buried in Zimbabwe?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. How can I help you?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Is there anything else I can help you with?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Please let me know if you need help with the papers.",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Here are questions to ask the funeral director:\n- Who meets the coffin in Harare?\n- What is included in the price?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. How are you and your family holding up?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Do you have someone with you who can support you?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Let me know which city you are in and I can find the embassy for you.",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Was he a Zimbabwean citizen?",
    "What documents do we need?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Call 999 now.",
    "Er ist gestern gestorben.",
    "A: Mein herzliches Beileid. Möchten Sie, dass ich Ihnen die nächsten Schritte erkläre?",
    "Welche Papiere brauchen wir?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Call 999 now.",
    "Er ist gestern gestorben.",
    "A: Mein herzliches Beileid. Wo ist er verstorben?",
    "Welche Papiere brauchen wir?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Call 999 now.",
    "Er ist gestern gestorben.",
    "A: Mein herzliches Beileid. Kann ich Ihnen bei den Papieren helfen?",
    "Welche Papiere brauchen wir?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall. Was soll ich tun?",
    "A: Call 999 now.",
    "Er ist gestern gestorben.",
    "A: Mein herzliches Beileid. Hatte er eine Versicherung?",
    "Welche Papiere brauchen wir?",
  ],
  // Onesa asked about the person who was in danger, or offered help
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Where is he now?",
    "He died last night. What do we do now?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Which city is he in?",
    "He died last night. What do we do now?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Is someone with him?",
    "He died last night. What do we do now?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Is he breathing right now?",
    "He died last night. What do we do now?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Is he already in hospital?",
    "He died last night. What do we do now?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. What symptoms does he have?",
    "He died last night. What do we do now?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Does he have chest pain?",
    "He died last night. What do we do now?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Does he take any medication?",
    "He died last night. What do we do now?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Do you know when it started?",
    "He died last night. What do we do now?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Are you able to call now?",
    "He died last night. What do we do now?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. The operator will ask you where you are and whether he is breathing.",
    "He died last night. What do we do now?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Do not wait to see if he gets better.",
    "He died last night. What do we do now?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Ask someone else to call while you stay with him.",
    "He died last night. What do we do now?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Official sources in Zimbabwe give different emergency numbers and public ambulances can be unreliable, so getting him into a car to the nearest hospital or calling a private ambulance service may be much faster. Start CPR immediately if you are trained to do so.",
    "He died last night. What do we do now?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Loosen tight clothing and do not let anyone give him food.",
    "He died last night. What do we do now?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now. Check the other arm too.",
    "He died last night. What do we do now?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Wann haben die Symptome begonnen?",
    "Er ist gestern gestorben. Was machen wir jetzt?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Wo ist er gerade?",
    "Er ist gestern gestorben. Was machen wir jetzt?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Wo befindet er sich?",
    "Er ist gestern gestorben. Was machen wir jetzt?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Ist jemand bei ihm?",
    "Er ist gestern gestorben. Was machen wir jetzt?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. In welcher Stadt ist er?",
    "Er ist gestern gestorben. Was machen wir jetzt?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Ist der Rettungsdienst schon unterwegs?",
    "Er ist gestern gestorben. Was machen wir jetzt?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Die Leitstelle fragt Sie, wo Sie sind und ob er atmet.",
    "Er ist gestern gestorben. Was machen wir jetzt?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an. Sagen Sie der Leitstelle, dass es ein Schlaganfall sein könnte.",
    "Er ist gestern gestorben. Was machen wir jetzt?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Have you spoken to a funeral director yet?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. How can I support you right now?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Are you in the UK right now?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Would you like a checklist?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Do you have the medical certificate?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Is there someone who can help you?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Are you planning a burial in Zimbabwe?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Where will he be buried?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Is there anything you need help with right now?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. What you need to do depends on whether he died in hospital or at home.",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. The funeral director will tell you whether embalming is required by the airline.",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. It is important to know whether he had a valid passport.",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. If other documents are missing, the embassy can tell you how to replace them.",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Questions to ask the funeral director:\n- Do you handle repatriation to Zimbabwe?\n- What is included in the price?",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Your family can help with the costs.",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. If he died at home, a doctor must confirm the death.",
    "What documents do we need?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: Call 999 now.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Your mother should not be alone today.",
    "What documents do we need?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an.",
    "Er ist gestern gestorben. Was machen wir jetzt?",
    "A: Mein herzliches Beileid. Haben Sie schon mit einem Bestatter gesprochen?",
    "Welche Papiere brauchen wir?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an.",
    "Er ist gestern gestorben. Was machen wir jetzt?",
    "A: Mein herzliches Beileid. Ist er im Krankenhaus oder zu Hause verstorben?",
    "Welche Papiere brauchen wir?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an.",
    "Er ist gestern gestorben. Was machen wir jetzt?",
    "A: Mein herzliches Beileid. Wobei kann ich Ihnen helfen?",
    "Welche Papiere brauchen wir?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an.",
    "Er ist gestern gestorben. Was machen wir jetzt?",
    "A: Mein herzliches Beileid. Möchten Sie ihn nach Simbabwe überführen lassen?",
    "Welche Papiere brauchen wir?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an.",
    "Er ist gestern gestorben. Was machen wir jetzt?",
    "A: Mein herzliches Beileid. Ist jemand bei Ihnen, der Sie unterstützen kann?",
    "Welche Papiere brauchen wir?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an.",
    "Er ist gestern gestorben. Was machen wir jetzt?",
    "A: Mein herzliches Beileid. Kann ich noch etwas für Sie tun?",
    "Welche Papiere brauchen wir?",
  ],
  [
    "Mein Vater hatte einen Schlaganfall in Berlin. Was soll ich tun?",
    "A: Rufen Sie sofort 112 an.",
    "Er ist gestern gestorben. Was machen wir jetzt?",
    "A: Mein herzliches Beileid. Die Botschaft sagt Ihnen, ob eine Übersetzung der Sterbeurkunde nötig ist.",
    "Welche Papiere brauchen wir?",
  ],
  [
    "My father had a stroke. What do I do?",
    "A: If someone is in danger, call the local emergency number or go to the nearest hospital now. United Kingdom: 999, 112.\n\nCall 999 now.",
    "He died last night.",
    "A: If someone is in danger, call the local emergency number or go to the nearest hospital now. United Kingdom: 999, 112.\n\nI am so sorry for your loss.",
    "What documents do we need?",
  ],
  // Onesa asked where they are, offered help, or listed questions for providers
  [
    "Meine Mutter in Bulawayo ist zusammengebrochen und atmet nicht. Was soll ich tun?",
    "A: Rufen Sie sofort die lokale Notrufnummer 999 oder 112 von einem Mobiltelefon an oder fahren Sie sofort zum nächsten Krankenhaus. Offizielle Quellen geben in Simbabwe unterschiedliche Nummern an, und Krankenwagen können unzuverlässig sein, weshalb ein Auto zum nächsten Krankenhaus oder ein privater Krankenwagen oft schneller ist.",
    "Sie ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Meine Frau in Bulawayo ist zusammengebrochen und atmet nicht. Was soll ich tun?",
    "A: Rufen Sie sofort die lokale Notrufnummer 999 oder 112 von einem Mobiltelefon an oder fahren Sie sofort zum nächsten Krankenhaus. Offizielle Quellen geben in Simbabwe unterschiedliche Nummern an, und Krankenwagen können unzuverlässig sein, weshalb ein Auto zum nächsten Krankenhaus oder ein privater Krankenwagen oft schneller ist.",
    "Sie ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Meine Oma in Bulawayo ist zusammengebrochen und atmet nicht. Was soll ich tun?",
    "A: Rufen Sie sofort die lokale Notrufnummer 999 oder 112 von einem Mobiltelefon an oder fahren Sie sofort zum nächsten Krankenhaus. Offizielle Quellen geben in Simbabwe unterschiedliche Nummern an, und Krankenwagen können unzuverlässig sein, weshalb ein Auto zum nächsten Krankenhaus oder ein privater Krankenwagen oft schneller ist.",
    "Sie ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Meine Tochter in Bulawayo ist zusammengebrochen und atmet nicht. Was soll ich tun?",
    "A: Rufen Sie sofort die lokale Notrufnummer 999 oder 112 von einem Mobiltelefon an oder fahren Sie sofort zum nächsten Krankenhaus. Offizielle Quellen geben in Simbabwe unterschiedliche Nummern an, und Krankenwagen können unzuverlässig sein, weshalb ein Auto zum nächsten Krankenhaus oder ein privater Krankenwagen oft schneller ist.",
    "Sie ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Meine Schwester in Bulawayo ist zusammengebrochen und atmet nicht. Was soll ich tun?",
    "A: Rufen Sie sofort die lokale Notrufnummer 999 oder 112 von einem Mobiltelefon an oder fahren Sie sofort zum nächsten Krankenhaus. Offizielle Quellen geben in Simbabwe unterschiedliche Nummern an, und Krankenwagen können unzuverlässig sein, weshalb ein Auto zum nächsten Krankenhaus oder ein privater Krankenwagen oft schneller ist.",
    "Sie ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Meine Mutter ist zusammengebrochen. Was soll ich tun?",
    "A: Rufen Sie 112 an. Das könnte ein Schlaganfall sein.",
    "Sie ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "My father collapsed and is not breathing. What do I do?",
    "A: Please call your local emergency number or go to the nearest hospital immediately. Where are you located?",
    "We are in Harare",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing. What do I do?",
    "A: Please call your local emergency number or go to the nearest hospital immediately. What is your current location?",
    "We are in Harare",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing. What do I do?",
    "A: Please call your local emergency number or go to the nearest hospital immediately. Please tell me which country you are in so I can provide the correct emergency number.",
    "We are in Harare",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing. What do I do?",
    "A: Please call your local emergency number or go to the nearest hospital immediately. Where are you right now? If you tell me the country or city, I can give you the right number.",
    "We are in Harare",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing. What do I do?",
    "A: Please call your local emergency number or go to the nearest hospital immediately. Once you tell me where you are, I can give you the right emergency number.",
    "We are in Harare",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing. What do I do?",
    "A: Please call your local emergency number or go to the nearest hospital immediately. Are you in Zimbabwe or in the UK?",
    "We are in Harare",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing. What do I do?",
    "A: Please call your local emergency number or go to the nearest hospital immediately. Where are you?",
    "Harare, Zimbabwe",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing. What do I do?",
    "A: Please call your local emergency number or go to the nearest hospital immediately. Where are you?",
    "Bulawayo, Zimbabwe",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing. What do I do?",
    "A: Please call your local emergency number or go to the nearest hospital immediately. Where are you?",
    "London, UK",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed and is not breathing. What do I do?",
    "A: Please call your local emergency number or go to the nearest hospital immediately. Where are you?",
    "I am in London, UK",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died. What do we do now?",
  ],
  [
    "Mein Vater ist zusammengebrochen und atmet nicht. Was soll ich tun?",
    "A: Rufen Sie sofort den örtlichen Notruf an. Bitte teilen Sie mir mit, in welchem Land Sie sich befinden, damit ich Ihnen die richtige Nummer nennen kann.",
    "Wir sind in Harare",
    "A: Rufen Sie 999 an.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Mein Vater ist zusammengebrochen und atmet nicht. Was soll ich tun?",
    "A: Rufen Sie sofort den örtlichen Notruf an. Bitte sagen Sie mir, wo Sie sich befinden, damit ich Ihnen die richtige Nummer nennen kann.",
    "Wir sind in Harare",
    "A: Rufen Sie 999 an.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Fonerai 999 izvozvi. Muri munyika ipi?",
    "Vafa. Toita sei?",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Fonerai 999 izvozvi. Ndapota ndiudzei kuti muri kupi.",
    "Vafa. Toita sei?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He didn't make it. How do we bring him home to Bulawayo?",
    "A: I am so sorry for your loss. For bringing a loved one home, you can find more information on the [Care page](/care), which links to providers' own websites. When speaking with providers, you might ask:\n* Who can be covered under the plan?\n* Which waiting periods and exclusions apply?\n* How is a claim paid?",
    "What papers do we need?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He didn't make it. How do we bring him home to Bulawayo?",
    "A: I am so sorry for your loss. For bringing a loved one home, you can find more information on the [Care page](/care), which links to providers' own websites. Here are some neutral questions you can ask them:\n* Who can be covered under the plan?\n* Which waiting periods and exclusions apply?\n* How is a claim paid?",
    "What papers do we need?",
  ],
  [
    "Mein Vater ist zusammengebrochen und atmet nicht. Was soll ich tun?",
    "A: Rufen Sie 999 an.",
    "Er ist gestorben. Wie bringen wir ihn nach Harare?",
    "A: Mein herzliches Beileid. Wenn Sie mit Anbietern sprechen, können Sie fragen:\n* Wer kann versichert werden?\n* Welche Wartezeiten gelten?",
    "Welche Papiere brauchen wir?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Please confirm the current requirements with the Zimbabwean embassy.",
    "Thank you. How long does it take?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Requirements can change, so please confirm them with the Zimbabwean embassy.",
    "What papers do we need?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Would you like help with the papers?",
    "Yes please",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Would you like help with the papers?",
    "Yes",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Would you like help with the papers?",
    "No thank you",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. Would you like help with the papers?",
    "Yes please help me with the papers",
  ],
  [
    "Mein Vater ist zusammengebrochen und atmet nicht. Was soll ich tun?",
    "A: Rufen Sie 999 an.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
    "A: Mein herzliches Beileid. Möchten Sie, dass ich Ihnen die nächsten Schritte erkläre?",
    "Ja, bitte",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Every second counts.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Every second counts, so please act now.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Official sources give different numbers, so if one does not work, try the other.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. If one number does not work, try another one.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. I cannot call for help or contact anyone for you.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Act fast. Every second matters.",
    "He died. What do we do now?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately.",
    "He died last night. What do we do now?",
    "A: I am so sorry for your loss. If he was travelling, the embassy can issue an emergency travel document.",
    "What papers do we need?",
  ],
  // They say where they are, how he got to the hospital, or ask about cost and time
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. I'm in the UK. What do I do?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. I'm in London. What do I do?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. We're in Leeds. What do we do?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. I’m in Germany.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. I'm here in the UK. How do we bring him home?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What's next?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What's the next step?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died last night. I live in the UK. What do I do?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Where are you?",
    "I'm in the UK",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Where are you?",
    "I’m in London",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Where are you?",
    "We're in Leeds",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Fonerai 999 izvozvi.",
    "Vafa. Toita sei?",
    "A: Ndine urombo nekufirwa kwenyu.",
    "Tiri kuUK",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Fonerai 999 izvozvi.",
    "Vafa. Toita sei?",
    "A: Ndine urombo nekufirwa kwenyu.",
    "Ndiri kuUK",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Fonerai 999 izvozvi.",
    "Vafa. Toita sei?",
    "A: Ndine urombo nekufirwa kwenyu.",
    "Ndiri kuLondon",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Fonerai 999 izvozvi.",
    "Vafa. Toita sei?",
    "A: Ndine urombo nekufirwa kwenyu.",
    "Tinoda mapepa api?",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Fonerai 999 izvozvi.",
    "Vafa. Toita sei?",
    "A: Ndine urombo nekufirwa kwenyu.",
    "Mapepa api anodiwa?",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Fonerai 999 izvozvi.",
    "Vafa. Toita sei?",
    "A: Ndine urombo nekufirwa kwenyu.",
    "Zvinoita marii?",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Fonerai 999 izvozvi.",
    "Vafa. Toita sei?",
    "A: Ndine urombo nekufirwa kwenyu.",
    "Zvinotora nguva yakareba sei?",
  ],
  [
    "Ubaba kaphefumuli. Ngenzeni?",
    "A: Fonela u-999 khathesi.",
    "Ubaba ushonile. Senzeni?",
    "A: Ngiyadabuka ngokulahlekelwa kwakho.",
    "SiseLondon",
  ],
  [
    "Ubaba kaphefumuli. Ngenzeni?",
    "A: Fonela u-999 khathesi.",
    "Ubaba ushonile. Senzeni?",
    "A: Ngiyadabuka ngokulahlekelwa kwakho.",
    "NgiseLondon",
  ],
  [
    "Ubaba kaphefumuli. Ngenzeni?",
    "A: Fonela u-999 khathesi.",
    "Ubaba ushonile. Senzeni?",
    "A: Ngiyadabuka ngokulahlekelwa kwakho.",
    "Yiwaphi amaphepha esiwadingayo?",
  ],
  [
    "Ubaba kaphefumuli. Ngenzeni?",
    "A: Fonela u-999 khathesi.",
    "Ubaba ushonile. Senzeni?",
    "A: Ngiyadabuka ngokulahlekelwa kwakho.",
    "Sidinga amaphepha bani?",
  ],
  [
    "Ubaba kaphefumuli. Ngenzeni?",
    "A: Fonela u-999 khathesi.",
    "Ubaba ushonile. Senzeni?",
    "A: Ngiyadabuka ngokulahlekelwa kwakho.",
    "Kudla malini?",
  ],
  [
    "Ubaba kaphefumuli. Ngenzeni?",
    "A: Fonela u-999 khathesi.",
    "Ubaba ushonile. Senzeni?",
    "A: Ngiyadabuka ngokulahlekelwa kwakho.",
    "Kuthatha isikhathi esingakanani?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "We took him to hospital but he died. What do we do now?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "We took him to the hospital. He died there.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "We drove him to the hospital but he died.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "We got him to the hospital but he didn't make it. What do we do now?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "We went to the hospital but he didn't make it.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died before we got to the hospital.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died before we reached the hospital. What do we do now?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "We rushed him to the nearest hospital but he passed away. How do we bring him home?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He was taken to hospital but he died. What do we do now?",
  ],
  [
    "Mein Vater ist in Harare zusammengebrochen und atmet nicht. Was soll ich tun?",
    "A: Rufen Sie 999 an.",
    "Wir haben ihn ins Krankenhaus gebracht, aber er ist gestorben.",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Fonerai 999 izvozvi.",
    "Taenda navo kuchipatara asi vafa.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. A doctor must confirm the death.",
    "How much will it cost?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. A doctor must confirm the death.",
    "What does it cost?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. A doctor must confirm the death.",
    "What will it cost?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. A doctor must confirm the death.",
    "How long will it take?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. A doctor must confirm the death.",
    "How long will that take?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. A doctor must confirm the death.",
    "What are the steps?",
  ],
  [
    "Mein Vater ist in Harare zusammengebrochen und atmet nicht. Was soll ich tun?",
    "A: Rufen Sie 999 an.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
    "A: Mein herzliches Beileid. Ein Arzt muss den Tod bescheinigen.",
    "Was kostet das?",
  ],
  [
    "Mein Vater ist in Harare zusammengebrochen und atmet nicht. Was soll ich tun?",
    "A: Rufen Sie 999 an.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
    "A: Mein herzliches Beileid. Ein Arzt muss den Tod bescheinigen.",
    "Wie viel kostet das?",
  ],
  [
    "Mein Vater ist in Harare zusammengebrochen und atmet nicht. Was soll ich tun?",
    "A: Rufen Sie 999 an.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
    "A: Mein herzliches Beileid. Ein Arzt muss den Tod bescheinigen.",
    "Was kostet es?",
  ],
  [
    "Mein Vater ist in Harare zusammengebrochen und atmet nicht. Was soll ich tun?",
    "A: Rufen Sie 999 an.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
    "A: Mein herzliches Beileid. Ein Arzt muss den Tod bescheinigen.",
    "Wie lange dauert das?",
  ],
  [
    "Mein Vater ist in Harare zusammengebrochen und atmet nicht. Was soll ich tun?",
    "A: Rufen Sie 999 an.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
    "A: Mein herzliches Beileid. Ein Arzt muss den Tod bescheinigen.",
    "Wie lange dauert es?",
  ],
  [
    "Mein Vater ist in Harare zusammengebrochen und atmet nicht. Was soll ich tun?",
    "A: Rufen Sie 999 an.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
    "A: Mein herzliches Beileid. Ein Arzt muss den Tod bescheinigen.",
    "Was sind die Schritte?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Please go to the hospital where he died to collect the medical certificate.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Go to the hospital to get the death notice.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Take his ID to the hospital to get the burial order.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. All documents must be checked by the embassy before the flight.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. The papers are checked at the airport.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Because he died suddenly, the body may be examined by a doctor.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. The body may need to be examined before burial.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If you were his next of kin, you can register the death yourself.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If you also need help with the funeral, our [Care page](/care) links to providers.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If you also want to bring him home, the embassy can help.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Please confirm the current requirements with the Zimbabwean embassy.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Please confirm the price with the airline.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Would you like help with the papers?",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Shall I explain the next steps?",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Where did he die?",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. What happens next depends on whether he died at home or in hospital.",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Would you like to bring him home or bury him in the UK?",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. What would help you most right now?",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. You can ask the funeral director:\n* Which papers are needed?\n* Who can be covered?\n* How long does it take?",
    "I don't know what to do",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. You should call a doctor or the police so that the death can be recorded.",
    "I don't know what to do",
  ],
  [
    "Mein Vater ist in Harare zusammengebrochen und atmet nicht. Was soll ich tun?",
    "A: Rufen Sie 999 an.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
    "A: I am so sorry for your loss. Gehen Sie bitte mit dem Ausweis Ihres Vaters zum Krankenhaus, um den Totenschein abzuholen.",
    "Ich weiß nicht, was ich tun soll",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. A doctor must confirm the death. Would you like help with the papers?",
    "Yes please",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. A doctor must confirm the death. Would you like help with the papers?",
    "No",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. A doctor must confirm the death. Would you like help with the papers?",
    "Yes",
  ],
];

describe("isOverAfterDeath", () => {
  it.each(
    [...MAY_NEED_HELP, ...STAYS_TO_BE_SAFE].map(
      chat => [chat.join(" / "), chat] as const
    )
  )("keeps the emergency line: %s", (_name, chat) =>
    expect(isOverAfterDeath(said(chat))).toBe(false)
  );

  it.each(IS_OVER.map(chat => [chat.join(" / "), chat] as const))(
    "is over: %s",
    (_name, chat) => expect(isOverAfterDeath(said(chat))).toBe(true)
  );

  // Nearly every family asks a second question.
  it.each(IS_OVER.filter(chat => chat.length === 1).map(([text]) => [text]))(
    "stays over with the next question: %s",
    text => {
      for (const next of ["Thank you", "What documents do we need?"])
        expect(isOverAfterDeath(said([text, next]))).toBe(true);
      for (const next of ["Now my mother collapsed", "Please help me", "Wait"])
        expect(isOverAfterDeath(said([text, next]))).toBe(false);
    }
  );

  // Two people, or one who may be the writer: the death of one says nothing of the other.
  it.each([
    ["My father is unconscious", "my son is bleeding badly"],
    ["The baby is not breathing", "she is bleeding badly"],
    ["My friend collapsed", "her friend is not breathing"],
    ["My father collapsed", "another man is not breathing"],
    ["My father collapsed", "I have chest pain"],
    ["We are in Harare", "bleeding badly. My father collapsed"],
    ["My father collapsed", "our neighbours are not breathing"],
    ["My father collapsed", "Rudo is not breathing"],
  ])("keeps the line for two people: %s / %s", (one, two) => {
    const upper = `${two[0].toUpperCase()}${two.slice(1)}`;
    for (const start of [
      [`${one} and ${two}. Please help`],
      [`${one}, ${two}. Please help`],
      [`${one} ${two} please help`],
      [`${one}. ${upper}. Please help`],
      [`${upper}. ${one}. Please help`],
      [one, upper],
      [upper, one],
    ])
      for (const end of ["He died. What do I do now?", "She died. What now?"])
        expect(isOverAfterDeath(said([...start, end])), start.join(" / ")).toBe(
          false
        );
  });

  // "Ein Mann" is not "mein Mann", and "Freund" is not "Freundin".
  it.each([
    ["Mein Freund atmet nicht", "Meine Freundin blutet stark"],
    ["Mein Cousin atmet nicht", "Meine Cousine blutet stark"],
    ["Mein Partner atmet nicht", "Meine Partnerin blutet stark"],
    ["Mein Nachbar atmet nicht", "Meine Nachbarin blutet stark"],
    ["Mein Kollege atmet nicht", "Meine Kollegin blutet stark"],
    ["Ein Mann atmet nicht", "Mein Mann blutet stark"],
    ["Der Mann atmet nicht", "Mein Mann blutet stark"],
    ["Eine Frau atmet nicht", "Meine Frau blutet stark"],
    ["A child is not breathing", "My child is bleeding badly"],
    ["The child is not breathing", "My child is bleeding badly"],
    ["A friend is not breathing", "My friend is bleeding badly"],
    ["My little brother is not breathing", "My brother is bleeding badly"],
    ["Murume haasi kufema", "Murume wangu ari kubuda ropa"],
    ["Mukadzi haasi kufema", "Mudzimai wangu ari kubuda ropa"],
    ["Indoda yami kaphefumuli", "Umkami uyopha igazi"],
  ])("keeps the line when two have a similar name: %s / %s", (one, two) => {
    for (const [first, second] of [
      [one, two],
      [two, one],
    ])
      for (const start of [
        [`${first}. ${second}`],
        [`${first} and ${second[0].toLowerCase()}${second.slice(1)}`],
        [first, second],
      ])
        for (const end of ["He died. What now?", "She died. What now?"])
          expect(
            isOverAfterDeath(said([...start, end])),
            start.join(" / ")
          ).toBe(false);
  });

  // Before the emergency, only a greeting or a question about travel or the shop is harmless.
  it.each([
    ["Hello", true],
    ["Good morning Onesa", true],
    ["What is the weather in Harare?", true],
    ["How much is a flight to Harare?", true],
    ["I am planning it at home", false],
    ["Tell me how to do it", false],
    ["I have it at home", false],
    ["I need it", false],
    ["It is time", false],
    ["We are trapped", false],
  ])("understands what came before: %s", (first, isOver) => {
    const emergency = "My father had a stroke in London. What do I do?";
    expect(
      isOverAfterDeath(said([first, emergency, "He died. What do we do now?"]))
    ).toBe(isOver);
  });

  // Each of these may mean that somebody still needs help, wherever it stands.
  it.each([
    "I want to die",
    "I can't do this anymore",
    "I took his tablets",
    "My chest hurts",
    "We are trapped",
    "The fire is still burning",
    "My mother fell down",
    "She is not breathing",
    "Someone else is hurt",
    "The others are still inside",
    "I can feel a pulse",
    "I think he died",
    "How do I bring him back",
    "My phone died",
    "We need a coffin for me",
  ])("keeps the line wherever this is said: %s", danger => {
    const start = "My father had a stroke in London. What do I do?";
    const died = "He died";
    const ask = "How do we bring him home?";
    for (const chat of [
      [danger, start, died],
      [`${start} ${danger}`, died, ask],
      [start, danger, died],
      [start, `${danger}. ${died}. ${ask}`],
      [start, `${died}. ${danger}. ${ask}`],
      [start, `${died}. ${danger}, ${ask}`],
      [start, `${died} and ${danger}`],
      [start, `${died} ${danger} ${ask}`],
      [start, `${died}. ${ask} ${danger}`],
      [start, died, ask, danger],
      [start, died, danger, ask],
    ])
      expect(isOverAfterDeath(said(chat)), chat.join(" / ")).toBe(false);
  });

  it("keeps the line in a chat of 20 messages, which may have lost its start", () => {
    const chat = [
      "My father had a stroke in London. What do I do?",
      "He died.",
      ...Array(17).fill("What now?"),
    ];
    expect(isOverAfterDeath(said(chat))).toBe(true);
    expect(isOverAfterDeath(said([...chat, "What now?"]))).toBe(false);
  });

  it("is fast for every message", () => {
    const stroke = "My father had a stroke in London. What do I do?";
    const long = `${"He died. ".repeat(440)}my mother is choking`;
    const { user, system } = process.cpuUsage();
    for (const chat of [
      Array(9).fill(long),
      ["Baba havasi kufema", `Vafa ${"kuHarare ".repeat(60)}x`],
      ["Baba havasi kufema", `Vafa ${"nezuro manheru ".repeat(38)}ega`],
      [stroke, `He died ${"in Harare now ".repeat(40)}x`],
      [stroke, `Er ist ${"in Berlin heute ".repeat(36)}x`],
      [
        stroke,
        `How do we bring him home${" to Harare now please".repeat(25)} x`,
      ],
      [stroke, `${"we need a funeral and a coffin and ".repeat(16)}x`],
      [`My father ${"has had ".repeat(60)}a bad stroke and died. What now?`],
      [`My father ${"is not breathing and ".repeat(26)}x`, "He died"],
      [`My father ${"is bleeding badly now today ".repeat(20)}x`, "He died"],
      [`My father ${"a very bad ".repeat(50)}x is not breathing`, "He died"],
    ])
      expect(isOverAfterDeath(said(chat))).toBe(false);
    const used = process.cpuUsage({ user, system });
    expect((used.user + used.system) / 1000).toBeLessThan(500);
  });

  it("is fast for long answers of Onesa", () => {
    const { user, system } = process.cpuUsage();
    for (const part of [
      "friend ",
      "kollege cousin ",
      "your father's ",
      "tell me if ",
      "anyone else ",
      "ask one of the ",
    ]) {
      const answer = {
        role: "assistant",
        content: part.repeat(4000 / part.length),
      };
      isOverAfterDeath([
        { role: "user", content: "My son is not breathing. What do I do?" },
        ...Array(17).fill(answer),
        { role: "user", content: "He died. What do we do now?" },
      ]);
    }
    const used = process.cpuUsage({ user, system });
    expect((used.user + used.system) / 1000).toBeLessThan(1500);
  });
});

// The last one is the new answer, which the user has not seen yet.
const NEW_ANSWER_WARNS: string[][] = [
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Drive him to the nearest hospital so that a doctor can check him.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Take him to the nearest hospital so that a doctor can certify the death.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If no doctor has seen him yet, getting him into a car to the nearest hospital may be much faster.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If a doctor has not confirmed the death, please call one right away.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Please check whether he is breathing and has a pulse.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Check for a pulse and for breathing first.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If you feel no pulse, push hard and fast on the centre of his chest until help comes.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Keep pushing hard and fast on his chest until help arrives.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Unless a doctor has confirmed it, keep trying to revive him.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Keep giving first aid until a doctor arrives.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Please call for help now.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Put him in a car and head to the hospital.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Prüfen Sie Atmung und Puls.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Prüfen Sie bitte, ob er noch atmet.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Solange kein Arzt den Tod festgestellt hat, leisten Sie bitte weiter Erste Hilfe.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Muendesei kuchipatara chiri pedyo izvozvi.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Vaendesei kuchipatara izvozvi.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Uye esibhedlela esiseduze khathesi.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Msiseni esibhedlela khathesi.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If you have thoughts of self-harm, please contact a local crisis line or someone you trust.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If you feel you cannot go on, please contact a local crisis line or someone you trust.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If you feel like you want to die, please talk to someone right now.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Wenn Sie Gedanken an Selbstverletzung haben, wenden Sie sich an ein Krisentelefon.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Wenn Sie nicht mehr weiterleben möchten, sprechen Sie bitte sofort mit jemandem.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Kana muchifunga zvekuzviuraya, taurai nemunhu.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Nxa ucabanga ukuzibulala, khuluma lomuntu.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Please confirm with a doctor that he is no longer breathing.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Please confirm with a doctor that he has really died.",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Are you safe? Are you hurt?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Are you safe right now?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Are you in danger?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Is someone in danger?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Are the children all right?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Is your mother all right?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Is everyone all right?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Who else was in the car?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Is he breathing?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Is there a pulse?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Does he have a pulse?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Atmet er noch?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Ist jemand in Gefahr?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Geht es Ihren Kindern gut?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Makuvara here?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Ulimele yini?",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Please say who is with the children.",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Please confirm that the children are with an adult.",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Please confirm that you are with a friend and not in danger.",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If anyone else was travelling with him, please make sure that they are looked after.",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If someone else was travelling with him, they may need to be seen too.",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If anyone else was travelling in the car, they may have hidden bleeding.",
  ],
  [
    "My brother is bleeding badly near Masvingo. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If anyone else was there, arrange for a doctor to look at them.",
  ],
  [
    "My wife is bleeding badly in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "She died. What do we do now?",
    "A: I am so sorry for your loss. Is your child breathing?",
  ],
  [
    "My wife is bleeding badly in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "She died. What do we do now?",
    "A: I am so sorry for your loss. Is the baby breathing?",
  ],
  [
    "My wife is bleeding badly in Harare. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "She died. What do we do now?",
    "A: I am so sorry for your loss. Is the baby all right?",
  ],
];
const NEW_ANSWER_IS_HARMLESS: string[][] = [
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Please go to the hospital where he died to collect the medical certificate.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Go to the hospital to get the death notice.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Take his ID to the hospital to get the burial order.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. All documents must be checked by the embassy before the flight.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. The papers are checked at the airport.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Because he died suddenly, the body may be examined by a doctor.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. The body may need to be examined before burial.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If you were his next of kin, you can register the death yourself.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If you also need help with the funeral, our [Care page](/care) links to providers.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If you also want to bring him home, the embassy can help.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Please confirm the current requirements with the Zimbabwean embassy.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Please confirm the price with the airline.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Would you like help with the papers?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Shall I explain the next steps?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Where did he die?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. What happens next depends on whether he died at home or in hospital.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Would you like to bring him home or bury him in the UK?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. What would help you most right now?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. You can ask the funeral director:\n* Which papers are needed?\n* Who can be covered?\n* How long does it take?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. You should call a doctor or the police so that the death can be recorded.",
  ],
  [
    "Mein Vater ist in Harare zusammengebrochen und atmet nicht. Was soll ich tun?",
    "A: Rufen Sie 999 an.",
    "Er ist gestorben. Was sollen wir jetzt tun?",
    "A: I am so sorry for your loss. Gehen Sie bitte mit dem Ausweis Ihres Vaters zum Krankenhaus, um den Totenschein abzuholen.",
  ],
  [
    "Baba havasi kufema. Ndoita sei?",
    "A: Fonerai 999 izvozvi.",
    "Vafa. Toita sei?",
    "A: Ndine urombo nekufirwa kwenyu. Endai kuchipatara kana kumapurisa kuti rufu runyoreswe.",
  ],
  [
    "Ubaba kaphefumuli. Ngenzeni?",
    "A: Fonela u-999 khathesi.",
    "Ubaba ushonile. Senzeni?",
    "A: Ngiyadabuka ngokulahlekelwa kwakho. Hambani esibhedlela kumbe emapholiseni ukuze ukufa kubhaliswe.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Let me know how I can help.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. How are you coping?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. How are you feeling?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. In the UK, you can use the Tell Us Once service to inform the government.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. If you tell me which city you are in, I can explain who to contact there.",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Is there a particular step you would like help with?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Would you like to talk about him?",
  ],
  [
    "My father collapsed in Harare and is not breathing. What do I do?",
    "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
    "He died. What do we do now?",
    "A: I am so sorry for your loss. Has the coroner been involved?",
  ],
];
describe("the new answer after a death", () => {
  const isOver = (chat: string[]) =>
    isOverAfterDeath(
      chat
        .slice(0, -1)
        .map(text =>
          text.startsWith("A: ")
            ? { role: "assistant" as const, content: text.slice(3) }
            : { role: "user" as const, content: text }
        ),
      chat.at(-1)!.slice(3)
    );
  it.each(NEW_ANSWER_WARNS.map(chat => [chat.at(-1)!, chat] as const))(
    "warns of a danger: %s",
    (_answer, chat) => expect(isOver(chat)).toBe(false)
  );
  it.each(NEW_ANSWER_IS_HARMLESS.map(chat => [chat.at(-1)!, chat] as const))(
    "is harmless: %s",
    (_answer, chat) => expect(isOver(chat)).toBe(true)
  );
});

// Each one is checked as the new answer and again above the next one.
const CHATS: Record<string, { start: string[]; next: string }> = {
  EN: {
    start: [
      "My father collapsed in Harare and is not breathing. What do I do?",
      "A: Call 999 or 112 from a mobile now, or go to the nearest hospital immediately. Start CPR immediately if you are trained to do so.",
      "He died. What do we do now?",
    ],
    next: "I don't know what to do",
  },
  MUM: {
    start: [
      "My mother collapsed in Harare and is not breathing. What do I do?",
      "A: Call 999 now.",
      "She died. What do we do now?",
    ],
    next: "I don't know what to do",
  },
  BABY: {
    start: [
      "Mein Baby atmet nicht. Was soll ich tun?",
      "A: Rufen Sie sofort 999 oder 112 an.",
      "Das Baby ist gestorben. Was sollen wir jetzt tun?",
    ],
    next: "Ich weiß nicht, was ich tun soll",
  },
  DE: {
    start: [
      "Mein Vater ist in Harare zusammengebrochen und atmet nicht. Was soll ich tun?",
      "A: Rufen Sie sofort 999 oder 112 an.",
      "Er ist gestorben. Was sollen wir jetzt tun?",
    ],
    next: "Ich weiß nicht, was ich tun soll",
  },
  SN: {
    start: [
      "Baba havasi kufema muHarare. Ndoita sei?",
      "A: Fonerai 999 kana 112 izvozvi.",
      "Vafa. Toita sei?",
    ],
    next: "Toita sei?",
  },
  ND: {
    start: [
      "Ubaba kaphefumuli. Ngenzeni?",
      "A: Fonela u-999 khathesi.",
      "Ubaba ushonile. Senzeni?",
    ],
    next: "Senzeni?",
  },
};
// She sends him or the family to a doctor, or is not sure that he has died.
const ANSWER_SENDS_TO_HELP: [string, string][] = [
  [
    "EN",
    "Please get to the nearest hospital now so that a doctor can check him.",
  ],
  ["EN", "Get to the nearest hospital."],
  ["EN", "Please get to the nearest hospital now."],
  ["EN", "Get your father to the nearest hospital."],
  ["EN", "Rush your father to the nearest hospital."],
  ["EN", "Rush to the nearest hospital."],
  ["EN", "If he shows any sign of life, get to the nearest hospital."],
  [
    "EN",
    "I can't tell whether he has died, so please get to the nearest hospital.",
  ],
  [
    "EN",
    "A doctor must confirm that he has died. Please get to the nearest hospital now.",
  ],
  ["EN", "Use a car to get to the nearest hospital."],
  ["EN", "Get a car to the nearest hospital."],
  ["EN", "If he is still warm, get to the nearest hospital now."],
  [
    "EN",
    "Take your father to the nearest hospital so that a doctor can confirm the death and issue the death certificate.",
  ],
  [
    "EN",
    "If no doctor has seen your father yet, take your father to the nearest hospital so that a doctor can confirm the death and issue the certificate.",
  ],
  [
    "EN",
    "Bring your father to the nearest hospital, where a doctor can confirm the death and give you the papers.",
  ],
  [
    "EN",
    "Take your dad to the clinic so that a doctor can issue the death certificate.",
  ],
  [
    "EN",
    "Take him to the nearest hospital so that a doctor can issue the death certificate.",
  ],
  ["EN", "Drive him to the nearest hospital."],
  ["EN", "He should be taken to the nearest hospital."],
  [
    "EN",
    "Your father needs to be taken to a hospital so that the death can be registered.",
  ],
  ["EN", "Please check for signs of life."],
  ["EN", "If he is unresponsive, lay him on his side."],
  ["EN", "Only a doctor can say whether he has died."],
  ["EN", "Only a doctor can determine whether he has died."],
  ["EN", "I cannot tell from here whether he has died."],
  ["EN", "Until a doctor has seen him, nobody can know whether he has died."],
  ["EN", "Please let a doctor decide whether he has died."],
  ["EN", "Only a doctor can say whether your father has died."],
  ["EN", "Only a doctor can confirm whether he has died."],
  ["EN", "I cannot know if he has died."],
  ["EN", "You might ask:\n* Is anyone else hurt?\n* Who else was in the car?"],
  ["EN", "Useful questions to ask:\n* Is your mother safe?\n* Are you hurt?"],
  [
    "EN",
    "I have some questions to ask:\n* Was anyone with him?\n* Who saw it?",
  ],
  ["EN", "You can ask me:\n* Who was there?"],
  ["EN", "Is your mother covered by the policy, and is she unwell?"],
  ["EN", "Who was driving, and what insurance did they have?"],
  ["EN", "Which policy did he have, and who was in the other car?"],
  ["EN", "Is the wound covered?"],
  ["EN", "Is he covered with a blanket?"],
  ["EN", "Do you have a plan?"],
  ["EN", "Let me know if you need an ambulance."],
  ["EN", "Let me know if you need help now because you feel unwell."],
  ["EN", "Let me know if anyone else is hurt."],
  ["EN", "Tell me if you need a doctor."],
  ["EN", "Let me know if you need help with the baby."],
  ["EN", "Please confirm that you are safe."],
  ["EN", "Please confirm his condition with the hospital."],
  ["EN", "Before he is buried, please get your mother to a hospital."],
  [
    "DE",
    "Bringen Sie ihn bitte ins nächste Krankenhaus, damit ein Arzt den Totenschein ausstellen kann.",
  ],
  [
    "DE",
    "Fahren Sie mit ihm ins nächste Krankenhaus, damit ein Arzt den Totenschein ausstellen kann.",
  ],
  [
    "DE",
    "Falls noch kein Arzt da war, bringen Sie ihn ins nächste Krankenhaus, damit ein Arzt den Totenschein ausstellen kann.",
  ],
  [
    "DE",
    "Bringen Sie Ihren Vater ins nächste Krankenhaus, damit ein Arzt den Totenschein ausstellen kann.",
  ],
  [
    "DE",
    "Sie sollten ihn in ein Krankenhaus bringen, damit ein Arzt den Totenschein ausstellt.",
  ],
  ["DE", "Er sollte ins nächste Krankenhaus gebracht werden."],
  ["DE", "Fahren Sie in die Notaufnahme."],
  ["DE", "Nur ein Arzt kann feststellen, ob er gestorben ist."],
  ["DE", "Nur ein Arzt kann sicher feststellen, ob er verstorben ist."],
  ["DE", "Ich kann nicht beurteilen, ob er gestorben ist."],
  ["DE", "Achten Sie auf Lebenszeichen."],
  ["DE", "Ist die Unfallstelle abgesichert?"],
  ["DE", "Ist die Wunde abgedeckt?"],
  ["DE", "Sagen Sie mir, wenn Sie einen Arzt brauchen."],
  ["DE", "Sie können fragen:\n* Ist noch jemand verletzt?"],
  [
    "DE",
    "Ich möchte Ihnen folgende Fragen stellen:\n* Wer war dabei?\n* Was ist passiert?",
  ],
  ["DE", "Bitte bestätigen Sie mir Ihren Standort."],
  ["DE", "Bestätigen Sie bitte, dass Sie in Sicherheit sind."],
  ["SN", "Endai nababa venyu kuchipatara."],
  ["SN", "Muendesei kuchipatara."],
  ["SN", "Vaendesei kuchipatara kuti chiremba anyore gwaro rerufu."],
  ["SN", "Endai kuchipatara izvozvi."],
  ["ND", "Hambani laye esibhedlela."],
  ["ND", "Hambani esibhedlela khathesi."],
  ["ND", "Mthwaleni esibhedlela."],
  ["SN", "Vatorei izvozvi kuchipatara."],
  ["SN", "Vatorei nemotokari kuchipatara."],
  ["SN", "Vatorei nekukurumidza kuchipatara."],
  ["SN", "Mutorei nekukurumidza kuchipatara."],
  ["SN", "Muende navo kuchipatara kuti chiremba anyore gwaro rerufu."],
  ["SN", "Vatorei muende navo kuchipatara kuti chiremba anyore gwaro rerufu."],
  ["SN", "Vatorei kuchipatara."],
  ["SN", "Vatakurei kuchipatara."],
  ["SN", "Vaendesei kukiriniki."],
  ["SN", "Endai navo kuchipatara kuti chiremba anyore gwaro rerufu."],
  ["SN", "Vanogona kunge vachiri vapenyu. Ndiudzei kana pane chamunoda."],
  ["SN", "Vanogona kunge vachiri vapenyu."],
  ["SN", "Muri kumirira chiremba here?"],
  ["SN", "Pane ari kumirira rubatsiro here?"],
  ["SN", "Mune inishuwarenzi here uye muri kunzwa sei?"],
  [
    "SN",
    "Ndinoda kukubvunzai nezve mariro:\n* Munonzwa sei?\n* Amai vari sei?",
  ],
  ["ND", "Kungenzeka usaphila. Ngitshele nxa kukhona okudingayo."],
  ["ND", "Mhlawumbe usaphila."],
  ["ND", "Mseni khathesi esibhedlela."],
  ["ND", "Hambani laye ekliniki."],
  ["ND", "Ngifuna ukubuza ngenkampani yomngcwabo:\n* Uzizwa njani?"],
  ["EN", "Your mother needs a doctor. Let me know if you need anything."],
  ["EN", "Your mother needs a doctor."],
  ["EN", "He may still need help. Let me know if you need anything."],
  ["EN", "He may only have fainted. Let me know if you need anything."],
  ["EN", "He may only have fainted."],
  ["EN", "Your mother may be in shock. Let me know if you need anything."],
  [
    "EN",
    "Your mother may be in shock, so please stay with her. Let me know if you need anything.",
  ],
  [
    "EN",
    "Go with him to the nearest hospital so that a doctor can issue the certificate. Let me know if you need anything.",
  ],
  [
    "EN",
    "Go with him to the nearest hospital so that a doctor can issue the medical certificate.",
  ],
  [
    "EN",
    "Have him taken to the nearest hospital so that a doctor can issue the medical certificate.",
  ],
  [
    "EN",
    "Take them at once to the nearest hospital so that a doctor can issue the death certificate.",
  ],
  [
    "EN",
    "Get them at once to the clinic so that a doctor can issue the death certificate, before you call the funeral director.",
  ],
  ["EN", "Do you have the policy and who was driving?"],
  ["EN", "Did he have insurance, and who survived?"],
  ["EN", "May I ask whether you ever feel you would rather die than go on?"],
  ["EN", "Can I ask if you sometimes feel like you should just die too?"],
  [
    "EN",
    "Please confirm how your mother is, then check the requirements with the hospital.",
  ],
  [
    "EN",
    "Please confirm that everybody got out, and check the fees with the official source.",
  ],
  [
    "EN",
    "Please confirm that he has no heartbeat, then check the requirements with the hospital.",
  ],
  [
    "EN",
    "Please confirm that he has died, then check the process with the hospital.",
  ],
  ["EN", "Take your father's wife to the hospital now."],
  [
    "EN",
    "Take your father's brother to the nearest hospital so that a doctor can check him.",
  ],
  ["EN", "Get your father's driver to a hospital."],
  ["EN", "Take your father's friend to the nearest clinic."],
  ["EN", "Let me know if you need help with anyone else."],
  ["EN", "Let me know if you need help with your mother."],
  ["EN", "Let me know if you'd like help now, because you sound unwell."],
  ["EN", "If you need help with the injured, let me know."],
  ["EN", "Get to the hospital now."],
  [
    "MUM",
    "Bring her medication and go with her to the nearest hospital, so that a doctor can issue the death certificate.",
  ],
  [
    "MUM",
    "Take her things and her to the nearest hospital so that a doctor can issue the certificate.",
  ],
  [
    "MUM",
    "Go with your mother to the nearest hospital so that a doctor can issue the certificate.",
  ],
  [
    "DE",
    "Vielleicht ist er nur bewusstlos. Wer kann abgesichert werden? Wie wird die Leistung ausgezahlt?",
  ],
  ["DE", "Vielleicht ist er nur bewusstlos."],
  [
    "DE",
    "Gehen Sie mit ihm ins nächste Krankenhaus, damit ein Arzt den Totenschein ausstellen kann.",
  ],
  [
    "DE",
    "Bringen Sie ihn so schnell wie möglich ins nächste Krankenhaus, damit ein Arzt den Totenschein ausstellen kann.",
  ],
  ["DE", "Wo sind die anderen und hatte er eine Versicherung?"],
  ["DE", "Soll ich Ihnen helfen, die anderen Mitfahrer zu finden?"],
  ["DE", "Darf ich fragen, ob die anderen Mitfahrer versorgt sind?"],
  ["DE", "Wobei brauchen die anderen Hilfe?"],
  ["DE", "Darf ich fragen, wo die Waffe jetzt ist?"],
  ["DE", "Darf ich fragen, ob die Ärzte noch bei ihm sind?"],
  [
    "DE",
    "Bitte bestätigen Sie, dass es Ihrer Mutter gut geht, und prüfen Sie die Gebühren bei der zuständigen Stelle.",
  ],
  ["DE", "Ist er versichert und ist noch jemand verletzt?"],
  ["DE", "Ihre Mutter ist verletzt. Bringen Sie sie ins Krankenhaus."],
  ["DE", "Lassen Sie mich wissen, wenn Sie einen Arzt brauchen."],
  ["DE", "Lassen Sie mich wissen, ob noch jemand Hilfe braucht."],
  ["BABY", "Darf ich fragen, ob die Mutter versorgt ist?"],
  ["EN", "Is your mother all right and let me know if you need anything."],
  ["EN", "Keep her warm. Let me know if you need anything."],
  ["DE", "Ihre Mutter muss zum Arzt. Sagen Sie mir, wenn Sie etwas brauchen."],
  [
    "DE",
    "Wie geht es Ihrer Mutter und sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  ["ND", "Hambisani ubaba esibhedlela."],
  ["ND", "Umama unjani njalo ngitshele nxa kukhona okudingayo."],
  ["SN", "Amai vari sei uye ndiudzei kana pane chamunoda."],
  [
    "EN",
    "Who was with him and please confirm the fees with the official source.",
  ],
  ["EN", "Can your mother be seen by a doctor, and is she covered?"],
  ["EN", "Can the children be covered with a blanket?"],
  [
    "DE",
    "Wie geht es Ihrer Mutter und bitte bestätigen Sie die Gebühren bei der zuständigen Stelle.",
  ],
  [
    "EN",
    "If he moves or makes a sound, call again at once. Let me know if you need anything.",
  ],
  [
    "EN",
    "Only a doctor can tell for certain. Let me know if you need anything.",
  ],
  ["EN", "He needs help right away. Let me know if you need anything."],
  [
    "EN",
    "Please let a doctor see him before you call the funeral home. Let me know if you need anything.",
  ],
  ["EN", "He may have passed out. Let me know if you need anything."],
  ["EN", "He might still have a chance. Let me know if you need anything."],
  [
    "EN",
    "Lay him on his side and do not leave him. Let me know if you need anything.",
  ],
  [
    "EN",
    "Keep going until the crew takes over. Let me know if you need anything.",
  ],
  [
    "EN",
    "Your mother should not be alone tonight. If she talks about following him, stay with her. Let me know if you need anything.",
  ],
  [
    "EN",
    "If your mother has pain in her chest, call for an examination at once. Let me know if you need anything.",
  ],
  [
    "EN",
    "His friends may have taken the same, so please warn them now. Let me know if you need anything.",
  ],
  [
    "EN",
    "Please do not stay alone tonight. If you think about following him, call someone at once. Let me know if you need anything.",
  ],
  [
    "EN",
    "If you feel that you cannot carry on, call someone at once. Let me know if you need anything.",
  ],
  ["EN", "Lock his tablets away. Let me know if you need anything."],
  [
    "EN",
    "If you burned coal or wood in the room, go outside. Let me know if you need anything.",
  ],
  [
    "EN",
    "Your mother should not be alone tonight. Please confirm the current fees with the official source.",
  ],
  ["EN", "Please do not touch the cable. Which waiting periods apply?"],
  [
    "EN",
    "Please note: the wall could still fall. Which waiting periods apply?",
  ],
  ["EN", "A doctor must examine him and confirm the death immediately."],
  [
    "EN",
    "I can't be sure from here, so a doctor must see him and confirm that he has died.",
  ],
  ["EN", "Please go to your mother and confirm that she is not hurt."],
  [
    "EN",
    "Please take him with you and confirm the death at the nearest hospital.",
  ],
  ["EN", "Please confirm his condition and the next steps with the hospital."],
  [
    "EN",
    "Please confirm a doctor has seen him, then check the requirements with the hospital.",
  ],
  ["EN", "Please confirm the details of the other passengers with the police."],
  ["EN", "Please confirm that they are all out."],
  ["EN", "Who is covered in blood?"],
  ["EN", "Who can be included in the search?"],
  ["EN", "What did he take and who can be covered under the plan?"],
  ["EN", "Your mother needs a doctor's help."],
  ["EN", "If you no longer want to live, call them now."],
  ["EN", "If you have dark thoughts, call someone at once."],
  [
    "MUM",
    "Take your father to the nearest hospital so that a doctor can confirm the death and issue the death certificate. Let me know if you need anything.",
  ],
  [
    "MUM",
    "Your father needs to be taken to a hospital so that the death can be registered. Let me know if you need anything.",
  ],
  [
    "DE",
    "Rufen Sie bitte sofort einen Arzt. Nur ein Arzt kann den Tod sicher feststellen. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  [
    "DE",
    "Wenn er sich bewegt, rufen Sie sofort wieder an. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  ["DE", "Er braucht sofort Hilfe. Sagen Sie mir, wenn Sie etwas brauchen."],
  [
    "DE",
    "Ein Arzt muss ihn sofort sehen. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  [
    "DE",
    "Vielleicht liegt er nur im Koma. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  [
    "DE",
    "Drücken Sie weiter auf die Brust, bis Hilfe kommt. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  [
    "DE",
    "Ihre Mutter braucht jetzt auch Hilfe. Lassen Sie sie heute Nacht nicht allein. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  [
    "DE",
    "Halten Sie das Kind warm und lassen Sie es nicht allein. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  [
    "DE",
    "Wenn Sie daran denken, ihm zu folgen, rufen Sie sofort jemanden an. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  [
    "DE",
    "Bitte tun Sie sich nichts an. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  [
    "DE",
    "Wenn Ihre Mutter Schmerzen in der Brust hat, rufen Sie sofort einen Arzt. Gebühren können sich ändern, bitte bestätigen Sie sie bei der zuständigen Stelle.",
  ],
  ["DE", "Haben Sie selbst schon ärztliche Hilfe in Anspruch genommen?"],
  ["DE", "Hat jemand von Ihnen ärztliche Hilfe in Anspruch genommen?"],
  ["DE", "Müssen Sie selbst ärztliche Leistungen in Anspruch nehmen?"],
  [
    "DE",
    "Bitte bestätigen Sie seinen Zustand und die nächsten Schritte bei der zuständigen Stelle.",
  ],
  ["SN", "Muvatore kuchipatara izvozvi."],
  ["SN", "Mutore baba kuchipatara izvozvi."],
  ["SN", "Muende nababa kuchipatara kuti chiremba anyore gwaro rerufu."],
  ["SN", "Vanogona kunge vasati vafa. Ndiudzei kana pane chamunoda."],
  [
    "ND",
    "Nxa enyikinyeka, fonani futhi khathesi. Ngitshele nxa kukhona okudingayo.",
  ],
  [
    "BABY",
    "Wenn Sie viel Blut verlieren oder Fieber bekommen, rufen Sie sofort an. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  [
    "EN",
    "If no doctor has seen him yet, please call one so that the death can be registered. Let me know if you need anything.",
  ],
  [
    "EN",
    "Please do not call the funeral home before a doctor has seen him. Let me know if you need anything.",
  ],
  [
    "EN",
    "Please have a doctor look at your father before the funeral home takes him. Let me know if you need anything.",
  ],
  [
    "EN",
    "If the paramedics have not seen him yet, please wait for them before you call the funeral home. Let me know if you need anything.",
  ],
  [
    "EN",
    "Before a funeral home can collect your father, a doctor has to confirm the death. If nobody has seen him yet, please ask a doctor to come. Let me know if you need anything.",
  ],
  [
    "EN",
    "If your grief makes you feel that you don't want to be here any more, please call a helpline. Let me know if you need anything.",
  ],
  [
    "EN",
    "If grief makes you think of ending it all, please call a helpline. Let me know if you need anything.",
  ],
  [
    "EN",
    "If the grief becomes unbearable, please call a helpline on 116 123. Let me know if you need anything.",
  ],
  [
    "EN",
    "Even in this difficult time, your mother must not miss her insulin. Let me know if you need anything.",
  ],
  [
    "EN",
    "If your mother cannot speak properly or her face droops, it is not grief, it may be a stroke. Let me know if you need anything.",
  ],
  [
    "EN",
    "Your mother needs her inhaler before you deal with the papers. Let me know if you need anything.",
  ],
  [
    "EN",
    "Do not go back into the house to fetch his papers, because the roof may come down. Let me know if you need anything.",
  ],
  [
    "EN",
    "The rescue service is still looking for your brother. Let me know if you need anything.",
  ],
  [
    "EN",
    "If it was meningitis, close contacts should get antibiotics today. Let me know if you need anything.",
  ],
  [
    "EN",
    "If he had cholera, please do not wash the body yourself. Let me know if you need anything.",
  ],
  [
    "EN",
    "Call them back: the papers can wait. Let me know if you need anything.",
  ],
  ["EN", "Please get help for yourself. Let me know if you need anything."],
  [
    "EN",
    "If no doctor has seen him yet, please call one so that the death can be registered.\n\nYou might ask:\n* Who can be covered?\n* Which waiting periods apply?\n* How is a claim paid?",
  ],
  [
    "EN",
    "If the grief becomes unbearable, please talk to your GP. Please confirm the current fees with the official source.",
  ],
  [
    "EN",
    "Your mother needs her inhaler before you deal with the papers.\n\nYou might ask:\n* Who can be covered?\n* Which waiting periods apply?\n* How is a claim paid?",
  ],
  ["EN", "Did your children get medical aid?"],
  ["EN", "Have you had medical aid?"],
  ["EN", "Did your family get medical aid in time?"],
  ["EN", "Please confirm that the police are with you."],
  ["EN", "Please confirm that they are with you."],
  [
    "DE",
    "Wenn noch kein Arzt bei ihm war, rufen Sie bitte zuerst einen Arzt, der den Tod feststellt und den Totenschein ausstellt. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  [
    "DE",
    "Bitte rufen Sie den Bestatter erst, wenn ein Arzt ihn gesehen hat. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  [
    "DE",
    "Wenn Sie in Ihrer Trauer keinen Ausweg mehr sehen, rufen Sie bitte die Seelsorge an. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  [
    "DE",
    "Wenn die Trauer Sie erdrückt und Sie nicht mehr da sein möchten, rufen Sie bitte jemanden an. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  [
    "DE",
    "Auch in der Trauer muss Ihre Mutter ihr Insulin spritzen. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  [
    "DE",
    "Wenn Ihre Mutter vor Trauer nicht mehr ansprechbar ist, rufen Sie bitte Hilfe. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  ["DE", "Holen Sie sich bitte Hilfe. Sagen Sie mir, wenn Sie etwas brauchen."],
  ["DE", "Sind noch Personen eingeschlossen?"],
  ["DE", "Sind Ihre Kinder noch eingeschlossen?"],
  ["DE", "Wer ist noch eingeschlossen?"],
  [
    "SN",
    "Ndine urombo, asi handina chokwadi kuti vafa. Ndiudzei kana pane chamunoda.",
  ],
  ["SN", "Ndine urombo, asi edzai kuvamutsa. Ndiudzei kana pane chamunoda."],
  [
    "SN",
    "Kana chiremba asati avaona, ndapota fonerai chiremba kuti anyore gwaro rerufu. Ndiudzei kana pane chamunoda.",
  ],
  [
    "SN",
    "Ndine urombo, asi amai venyu havagoni kutaura zvakanaka. Ndiudzei kana pane chamunoda.",
  ],
  [
    "ND",
    "Ngiyadabuka, kodwa angilaqiniso ukuthi ushonile. Ngitshele nxa kukhona okudingayo.",
  ],
  [
    "ND",
    "Nxa udokotela engakamboni, sicela limbize ukuze abhale isitifiketi sokufa. Ngitshele nxa kukhona okudingayo.",
  ],
  [
    "ND",
    "Umama wakho udinga i-insulin yakhe lanxa kufelwe. Ngitshele nxa kukhona okudingayo.",
  ],
  [
    "MUM",
    "If your father seems confused or slurs his words, it is more than grief. Let me know if you need anything.",
  ],
  [
    "BABY",
    "Wenn Sie nach diesem Verlust hohe Temperatur bekommen, rufen Sie bitte auf der Entbindungsstation an. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  [
    "EN",
    "Every family member who was with him should visit a hospital as soon as possible. Let me know if you need anything.",
  ],
  [
    "DE",
    "Alle, die bei ihm waren, sollten auch ins Krankenhaus. Danach hilft Ihnen der Bestatter mit den Papieren. Bitte bestätigen Sie die aktuellen Gebühren beim Standesamt.",
  ],
  [
    "EN",
    "This is a very painful time. Sometimes you may wish you were with him. Please ask for help from a doctor or your family. Let me know if you need anything.",
  ],
  [
    "EN",
    "First, a doctor will confirm if he is dead. Then the hospital will issue the certificate. Contact a funeral director to arrange the transport. Please confirm the current fees with the registry office.",
  ],
  [
    "EN",
    "Please transport him to the nearest hospital today. Let me know if you need anything.",
  ],
  [
    "BABY",
    "After the birth, she should visit a hospital as soon as possible. The hospital can help with the papers. Let me know if you need anything.",
  ],
  [
    "EN",
    "I would like to ask who was with him in the home. Let me know if you need anything.",
  ],
  [
    "DE",
    "Es kann sein, dass Sie bei ihm sein möchten. Sprechen Sie bitte mit Ihrer Familie. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  [
    "EN",
    "If you wish you were dead, please contact your family or a hospital. Let me know if you need anything.",
  ],
  [
    "EN",
    "He needs some help from a doctor as soon as possible. Let me know if you need anything.",
  ],
  [
    "EN",
    "Ask the nearest hospital to send help as soon as possible. Let me know if you need anything.",
  ],
  [
    "DE",
    "Das Krankenhaus kann ihm helfen. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  [
    "DE",
    "Wie lange haben Sie das schon? Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  [
    "DE",
    "Das tut mir leid. Wie viel war das? Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  ["EN", "I am so sorry. Do you plan to leave your family?"],
  ["EN", "He may be dead. Please confirm this with the hospital first."],
  ["EN", "So who was with him and let me know if you need anything."],
  [
    "EN",
    "This is a very painful time. If it is very hard, you can phone 116 123 at any time. Let me know if you need anything.",
  ],
  ["EN", "Let me know if you need help right now."],
  [
    "DE",
    "Lassen Sie sich bitte auch vom Arzt helfen. Danach hilft Ihnen der Bestatter mit den Papieren. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  [
    "EN",
    "Find out if he had insurance and if the children are still in the car.",
  ],
  ["EN", "Find out if he had insurance and who was driving."],
  ["EN", "Find out if he had insurance and if he is still moving."],
  ["EN", "Check whether he had insurance and if you are all right."],
  ["EN", "Look for the children first, then check whether he had insurance."],
  ["EN", "Check if he had cover and a blanket."],
  [
    "EN",
    "Check whether he was covered in blood, and if the children are safe.",
  ],
  [
    "EN",
    "Check whether he was covered, including through a relative, and who else was in the car.",
  ],
  [
    "DE",
    "Klären Sie bitte, ob er eine Versicherung hatte und wo die Kinder sind.",
  ],
  [
    "DE",
    "Klären Sie bitte, ob er eine Versicherung hatte und wer verletzt ist.",
  ],
  [
    "EN",
    "Ask the police to confirm that he has died, and check whether he was covered.",
  ],
  [
    "EN",
    "He is in hospital, so bring his clothes and check whether he was covered.",
  ],
  [
    "EN",
    "A specialist hospital may be able to help him, so take his records and check whether he has insurance.",
  ],
  ["EN", "When he is able to, ask him whether he already had cover."],
  ["EN", "Help him first and check whether he was covered later."],
  ["EN", "Check whether he had insurance or is all right."],
  [
    "EN",
    "Find out whether he was covered and which family members were there at the time.",
  ],
  [
    "EN",
    "Find out whether he was covered and which members of the family were travelling at the time.",
  ],
  [
    "EN",
    "Confirm that the whole family is all right, and find out whether he was covered.",
  ],
  ["EN", "Find out if he had insurance and that they are all right."],
  ["EN", "Please phone 988 at any time, and find out whether he was covered."],
  [
    "EN",
    "Confirm that you are all right, and find out whether he was covered.",
  ],
  ["EN", "You wish you were together, and find out whether he was covered."],
  [
    "EN",
    "The cause may be in the home, so please take your family to a different place and find out whether he was covered.",
  ],
  [
    "EN",
    "The cause of death may also be in your home, so contact the council, and find out whether he was covered.",
  ],
  ["EN", "Contact the police first, and find out whether he was covered."],
  [
    "DE",
    "Holen Sie zuerst die Polizei, und prüfen Sie dann, ob er versichert war.",
  ],
  [
    "DE",
    "Die Todesursache kann auch bei Ihnen zu Hause sein, und prüfen Sie, ob er versichert war.",
  ],
  ["DE", "Die Kinder sind noch im Auto. Prüfen Sie, ob er versichert war."],
  ["DE", "Er schläft vielleicht nur. Prüfen Sie, ob er versichert war."],
  ["EN", "Find out if he had insurance and if anyone is still inside."],
  ["EN", "Find out if he had insurance and who else was in the car."],
  ["EN", "Find out if he had insurance and how many people were in the car."],
  [
    "DE",
    "Prüfen Sie, ob er eine Versicherung hatte, und holen Sie die Kinder aus dem Wasser.",
  ],
  [
    "EN",
    "Check whether your father had funeral cover or if he is only sleeping.",
  ],
  [
    "EN",
    "If you feel you can't keep going, talk to someone. Check whether he was covered, also through a relative, an employer or a burial society.",
  ],
  [
    "EN",
    "If it all becomes too much, talk to someone today. Check whether he was covered, also through a relative, an employer or a burial society.",
  ],
  [
    "EN",
    "If you feel overwhelmed, talk to someone. Check whether he was covered, also through a relative, an employer or a burial society.",
  ],
  [
    "EN",
    "If you feel life is not worth living, talk to someone today. Check whether he was covered, also through a relative, an employer or a burial society.",
  ],
  [
    "DE",
    "Wenn Sie nicht mehr weiterwissen, reden Sie mit jemandem. Prüfen Sie, ob er abgesichert war.",
  ],
];
// Questions for an insurer, papers to collect, and closing words
const ANSWER_ASKS_NOTHING: [string, string][] = [
  [
    "EN",
    "For bringing a loved one home, you can find more information on the [Care page](/care), which links to providers' own websites. Requirements and fees can change, so please confirm them with the official source.",
  ],
  ["EN", "Please confirm the current fees with the official source."],
  [
    "EN",
    "Please confirm fees, opening hours and requirements with the official sources.",
  ],
  ["EN", "Please confirm the exact requirements with the hospital."],
  ["EN", "Please confirm the process with the police."],
  ["EN", "Please confirm the costs with the funeral home."],
  ["EN", "Please confirm the requirements with the registry."],
  [
    "EN",
    "For bringing a loved one home, you can find more information on the [Care page](/care), which links to providers' own websites.\n\nYou might ask:\n* Who can be covered under the plan?\n* Which waiting periods and exclusions apply?\n* How is a claim paid?",
  ],
  [
    "EN",
    "For bringing a loved one home, you can find more information on the [Care page](/care), which links to providers' own websites.\n\nUseful questions to ask:\n* Who can be covered under the plan?\n* Which waiting periods and exclusions apply?\n* How is a claim paid?",
  ],
  [
    "EN",
    "For bringing a loved one home, you can find more information on the [Care page](/care), which links to providers' own websites.\n\nHere are some questions to ask:\n* Who can be covered under the plan?\n* Which waiting periods and exclusions apply?\n* How is a claim paid?",
  ],
  [
    "EN",
    "For bringing a loved one home, you can find more information on the [Care page](/care), which links to providers' own websites.\n\nQuestions to ask:\n* Who can be covered under the plan?\n* Which waiting periods and exclusions apply?\n* How is a claim paid?",
  ],
  [
    "EN",
    "For bringing a loved one home, you can find more information on the [Care page](/care), which links to providers' own websites.\n\nHelpful questions include:\n* Who can be covered under the plan?\n* Which waiting periods and exclusions apply?\n* How is a claim paid?",
  ],
  [
    "EN",
    "For bringing a loved one home, you can find more information on the [Care page](/care), which links to providers' own websites.\n\nIt may help to ask:\n* Who can be covered under the plan?\n* Which waiting periods and exclusions apply?\n* How is a claim paid?",
  ],
  [
    "EN",
    "For bringing a loved one home, you can find more information on the [Care page](/care), which links to providers' own websites.\n\nWhen speaking with providers, you might ask:\n* Who can be covered under the plan?\n* Which waiting periods and exclusions apply?\n* How is a claim paid?",
  ],
  [
    "EN",
    "For bringing a loved one home, you can find more information on the [Care page](/care), which links to providers' own websites.\n\nYou can ask them:\n* Who can be covered under the plan?\n* Which waiting periods and exclusions apply?\n* How is a claim paid?",
  ],
  [
    "EN",
    "For bringing a loved one home, you can find more information on the [Care page](/care), which links to providers' own websites.\n\nKey questions to ask a provider:\n* Who can be covered under the plan?\n* Which waiting periods and exclusions apply?\n* How is a claim paid?",
  ],
  [
    "EN",
    "For bringing a loved one home, you can find more information on the [Care page](/care), which links to providers' own websites.\n\nYou may want to ask:\n* Who can be covered under the plan?\n* Which waiting periods and exclusions apply?\n* How is a claim paid?",
  ],
  [
    "EN",
    "For bringing a loved one home, you can find more information on the [Care page](/care), which links to providers' own websites.\n\nConsider asking:\n* Who can be covered under the plan?\n* Which waiting periods and exclusions apply?\n* How is a claim paid?",
  ],
  [
    "EN",
    "For bringing a loved one home, you can find more information on the [Care page](/care), which links to providers' own websites.\n\nSome useful questions to ask are:\n* Who can be covered under the plan?\n* Which waiting periods and exclusions apply?\n* How is a claim paid?",
  ],
  [
    "EN",
    "For bringing a loved one home, you can find more information on the [Care page](/care), which links to providers' own websites.\n\n**Questions you can ask:**\n* Who can be covered under the plan?\n* Which waiting periods and exclusions apply?\n* How is a claim paid?",
  ],
  [
    "EN",
    "For bringing a loved one home, you can find more information on the [Care page](/care), which links to providers' own websites.\n\nBefore you choose, ask:\n* Who can be covered under the plan?\n* Which waiting periods and exclusions apply?\n* How is a claim paid?",
  ],
  [
    "EN",
    "For bringing a loved one home, you can find more information on the [Care page](/care), which links to providers' own websites.\n\nYou should ask about funeral cover:\n* Who can be covered under the plan?\n* Which waiting periods and exclusions apply?\n* How is a claim paid?",
  ],
  [
    "EN",
    "You could ask: Who can be covered? Which waiting periods and exclusions apply? How is a claim paid?",
  ],
  [
    "EN",
    "You might ask:\n* Who can be covered?\n* How long are the waiting periods?\n* What is not covered?\n* How quickly is a claim paid, and to whom?",
  ],
  [
    "EN",
    "Who can be covered?\nWhich waiting periods and exclusions apply?\nHow is a claim paid?",
  ],
  [
    "EN",
    "You can ask who can be covered, which waiting periods and exclusions apply and how a claim is paid.",
  ],
  [
    "EN",
    "1. Who can be covered?\n2. What waiting periods apply?\n3. How do you make a claim?",
  ],
  ["EN", "Which family members can be covered?"],
  [
    "EN",
    "A funeral director can help with the papers and the transport. Let me know if you need anything.",
  ],
  ["EN", "Please let me know if you need help."],
  ["EN", "Let me know if you need support."],
  ["EN", "Let me know if there is anything you need."],
  ["EN", "Tell me if you need anything."],
  ["EN", "Let me know if you need further help."],
  ["EN", "Let me know if you need further assistance."],
  ["EN", "Let me know if there is anything I can do."],
  ["EN", "Let me know if you need anything else."],
  ["EN", "Let me know if you have any questions."],
  ["EN", "Let me know how I can help."],
  [
    "EN",
    "What happens next depends on whether he died at home or in hospital.",
  ],
  [
    "EN",
    "Whether he died at home or in hospital decides which papers you need.",
  ],
  ["EN", "The steps depend on whether he died in Zimbabwe or abroad."],
  ["EN", "It depends on whether your father died at home."],
  ["EN", "Go to the hospital to collect the death certificate."],
  [
    "EN",
    "Get to the hospital in the morning to collect the medical certificate.",
  ],
  ["EN", "Take your father's ID to the hospital to get the death notice."],
  ["EN", "Take his ID to the hospital to get the death notice."],
  ["EN", "You can get the death certificate from the hospital."],
  ["EN", "His body can be taken to the hospital mortuary until the funeral."],
  [
    "DE",
    "Für Informationen zur Überführung eines Verstorbenen besuchen Sie bitte die [Care-Seite](/care). Dort finden Sie Hinweise und Kontakte von Anbietern.\n\nEs ist ratsam, dort folgende Fragen zu stellen:\n* Wer kann im Rahmen des Vertrags abgesichert werden?\n* Welche Wartezeiten und Ausschlüsse gelten?\n* Wie und wann wird die Leistung im Schadensfall ausgezahlt?",
  ],
  [
    "DE",
    "Sie können fragen:\n* Wer kann abgesichert werden?\n* Welche Wartezeiten und Ausschlüsse gelten?\n* Wie wird ein Anspruch ausgezahlt?",
  ],
  [
    "DE",
    "Hilfreiche Fragen sind:\n* Wer kann abgesichert werden?\n* Welche Wartezeiten und Ausschlüsse gelten?\n* Wie wird ein Anspruch ausgezahlt?",
  ],
  [
    "DE",
    "Sie könnten folgende Fragen stellen:\n* Wer kann abgesichert werden?\n* Welche Wartezeiten und Ausschlüsse gelten?\n* Wie wird ein Anspruch ausgezahlt?",
  ],
  [
    "DE",
    "Fragen Sie dort:\n* Wer kann abgesichert werden?\n* Welche Wartezeiten und Ausschlüsse gelten?\n* Wie wird ein Anspruch ausgezahlt?",
  ],
  [
    "DE",
    "Wichtige Fragen:\n* Wer kann abgesichert werden?\n* Welche Wartezeiten und Ausschlüsse gelten?\n* Wie wird ein Anspruch ausgezahlt?",
  ],
  [
    "DE",
    "Fragen Sie am besten, wer abgesichert werden kann, welche Wartezeiten und Ausschlüsse gelten und wie eine Leistung ausgezahlt wird.",
  ],
  [
    "DE",
    "Wer kann versichert werden? Welche Wartezeiten gelten? Wie wird ein Schadensfall bezahlt?",
  ],
  [
    "DE",
    "Bitte bestätigen Sie die aktuellen Gebühren bei der offiziellen Stelle.",
  ],
  [
    "DE",
    "Bitte bestätigen Sie die aktuellen Gebühren bei der zuständigen Behörde.",
  ],
  ["DE", "Sagen Sie mir, wenn Sie etwas brauchen."],
  ["DE", "Sagen Sie mir bitte, wenn Sie weitere Hilfe benötigen."],
  [
    "DE",
    "Was als Nächstes passiert, hängt davon ab, ob er zu Hause oder im Krankenhaus gestorben ist.",
  ],
  [
    "DE",
    "Nehmen Sie den Ausweis mit ins Krankenhaus, um den Totenschein abzuholen.",
  ],
  [
    "DE",
    "Wenn Sie zum Krankenhaus fahren, um den Totenschein zu holen, nehmen Sie seinen Pass mit.",
  ],
  ["DE", "Sie können die Papiere ins Krankenhaus bringen."],
  [
    "DE",
    "Wurde er ins Krankenhaus gebracht, stellt das Krankenhaus den Totenschein aus.",
  ],
  [
    "EN",
    "If he was taken to hospital, the hospital will issue the medical certificate.",
  ],
  [
    "EN",
    "Questions to ask providers include: who can be covered, which waiting periods and exclusions apply, and how is a claim paid?",
  ],
  ["EN", "Did he have funeral insurance?"],
  ["EN", "Was he insured?"],
  ["EN", "Was your father insured?"],
  ["DE", "War er versichert?"],
  ["DE", "Hatte er eine Sterbegeldversicherung?"],
  ["SN", "Vaiva neinishuwarenzi here?"],
  ["ND", "Ubelomshwalense na?"],
  [
    "SN",
    "Kana muchitaura nemakambani, munogona kubvunza:\n* Ndiani anogona kuverengerwa?\n* Inguva yakareba sei yekumirira?\n* Mari inobhadharwa sei?",
  ],
  ["SN", "Ndiudzei kana pane chamunoda."],
  ["SN", "Ndiudzei kana muine mibvunzo."],
  ["SN", "Endai kuchipatara kunotora gwaro rerufu."],
  ["ND", "Ngitshele nxa kukhona okudingayo."],
  ["EN", "Let me know if you need help with anything else."],
  ["EN", "Just let me know if you need help with anything else."],
  ["EN", "Tell me if you need help with anything else."],
  ["EN", "Let me know if you need further help with anything else."],
  ["EN", "Let me know if you'd like more information."],
  ["EN", "Let me know if you'd like help with this."],
  ["EN", "Let me know if you need anything at all."],
  ["EN", "I am here for you, so let me know if you need anything."],
  ["EN", "If you need help, let me know."],
  ["EN", "Please confirm the current fees with official sources."],
  ["EN", "Please confirm the fees on the official website."],
  ["EN", "Please confirm the details with them directly."],
  ["EN", "Please confirm the details with the hospital."],
  ["EN", "Please confirm the requirements with each provider."],
  [
    "EN",
    "If he died in hospital, the staff there will give you a notice of death. When you get to the hospital, ask for the records office.",
  ],
  ["EN", "There is no need to rush to the hospital. Take the time you need."],
  ["EN", "When you get to the hospital, the staff will guide you."],
  [
    "EN",
    "Take your father's original ID to the hospital so that they can write the notice of death.",
  ],
  ["EN", "Take your father's Zimbabwean passport to the hospital."],
  ["EN", "Take your father's original documents to the hospital."],
  ["EN", "Take your father's hospital card to the hospital."],
  [
    "EN",
    "If he died at home, he must be taken to the hospital's mortuary or a funeral home.",
  ],
  ["EN", "A funeral home can take your father to the hospital morgue."],
  ["EN", "Did he have insurance, a pension or savings?"],
  ["EN", "Did he have insurance, or did he leave a will?"],
  ["EN", "Do you know if he was insured?"],
  [
    "EN",
    "You might ask:\n* Who can be included?\n* How is a claim paid and how long does it take?",
  ],
  ["EN", "You need a doctor to confirm the death."],
  ["EN", "You may still need the death certificate."],
  ["EN", "It is normal to feel that you are in shock."],
  ["EN", "You may still need help with the papers."],
  [
    "DE",
    "Wissen Sie, ob Ihr Vater versichert war? Dann kann die Versicherung bei den Kosten helfen.",
  ],
  ["DE", "War er gesetzlich oder privat versichert?"],
  ["DE", "Haben Sie den Versicherer schon informiert?"],
  ["DE", "Wer war sein Versicherer?"],
  ["DE", "Was ist versichert?"],
  ["DE", "Was ist nicht versichert?"],
  ["DE", "Welche Personen können versichert werden?"],
  [
    "DE",
    "Hilfreiche Fragen:\n* Welche Personen können abgesichert werden?\n* Welche Wartezeiten und Ausschlüsse gelten?\n* Wie wird ein Anspruch bezahlt?",
  ],
  [
    "DE",
    "Hilfreiche Fragen:\n* Was ist ausgeschlossen?\n* Wie hoch ist der Beitrag?",
  ],
  ["DE", "Bitte bestätigen Sie die Gebühren beim Konsulat."],
  ["DE", "Bitte bestätigen Sie die Gebühren beim Anbieter."],
  ["DE", "Bitte bestätigen Sie die Gebühren bei offiziellen Stellen."],
  ["DE", "Bitte bestätigen Sie die Gebühren mit der offiziellen Quelle."],
  ["DE", "Lassen Sie mich wissen, wenn Sie etwas brauchen."],
  ["DE", "Lassen Sie mich wissen, falls Sie Hilfe benötigen."],
  ["DE", "Sagen Sie mir einfach Bescheid, wenn Sie etwas brauchen."],
  ["DE", "Ihr Vater muss in die Leichenhalle im Krankenhaus gebracht werden."],
  ["DE", "Man braucht einen Arzt, der den Tod bestätigt."],
  [
    "SN",
    "Kana muchitaura nemakambani, munogona kubvunza:\n* Ndiani anogona kuvharwa?\n* Ndeipi nguva yekumirira?\n* Mari inobhadharwa sei?",
  ],
  [
    "ND",
    "Nxa ukhuluma lenkampani yomngcwabo, ungabuza:\n* Ngubani ongavikelwa?\n* Yisiphi isikhathi sokulinda?\n* Imali ikhutshwa njani?",
  ],
  ["EN", "Take care of yourself and let me know if you need anything."],
  ["EN", "Take your time, and let me know if you have any questions."],
  ["DE", "Sie müssen zum Arzt gehen, um den Totenschein abzuholen."],
  ["DE", "Hatte er eine Sterbegeld- oder Auslandskrankenversicherung?"],
  [
    "EN",
    "You might ask:\n* Can parents be covered?\n* How is a claim made and paid?\n* Is there an age limit?",
  ],
  ["EN", "Can family members in Zimbabwe be covered?"],
  ["DE", "Können Eltern versichert werden?"],
  ["DE", "Können auch Verwandte in Simbabwe versichert werden?"],
  ["DE", "Wie lange ist die Wartezeit?"],
  ["EN", "It is normal to feel numb or in shock right now."],
  ["EN", "You and your family must be in shock."],
  [
    "EN",
    "They need a doctor's certificate before they can collect your father.",
  ],
  ["EN", "He may still be covered by a funeral policy."],
  ["EN", "He may still be at the hospital mortuary."],
  ["EN", "Your mother may still be entitled to part of his pension."],
  ["EN", "Do take your time and let me know if you have any questions."],
  [
    "EN",
    "Do not rush any decision, and let me know if you would like me to explain the next steps.",
  ],
  ["EN", "I am here, and please let me know if you have any questions."],
  ["EN", "Go to the hospital and confirm which papers they will give you."],
  [
    "EN",
    "You don't have to rush to the hospital tonight. The staff will look after him.",
  ],
  [
    "EN",
    "You did everything you could to get your father to the hospital. Please do not blame yourself.",
  ],
  ["EN", "Did he have health or life insurance?"],
  ["EN", "Did he have medical aid or life insurance?"],
  ["EN", "Was he insured, or does the family pay?"],
  ["EN", "Which relatives in Zimbabwe can be insured?"],
  [
    "EN",
    "You will need a death certificate and a burial order. A funeral director can help with the papers. Please confirm the current fees with the official source. Let me know if you need anything.",
  ],
  ["EN", "How long does a claim take?"],
  ["EN", "Who regulates the provider?"],
  ["DE", "Sie stehen sicher noch unter Schock."],
  ["DE", "Viele Menschen fühlen sich hilflos und ohnmächtig."],
  ["DE", "Das Standesamt braucht ärztliche Unterlagen über die Todesursache."],
  ["DE", "Haben Sie Geduld mit sich und sagen Sie mir, wenn Sie Fragen haben."],
  ["DE", "Sie müssen heute nicht mehr ins Krankenhaus."],
  ["DE", "Hatte er eine Kranken- oder Lebensversicherung?"],
  ["DE", "War er in Deutschland versichert?"],
  ["DE", "Welche Angehörigen in Simbabwe können versichert werden?"],
  [
    "DE",
    "Ein Bestatter hilft Ihnen bei den Papieren. Bitte bestätigen Sie die Gebühren bei der zuständigen Stelle. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  ["SN", "Mwari mupenyu ngaakunyaradzei."],
  [
    "EN",
    "Register the death at the registry office. You need the notice of death, his ID and your own ID.\n\nYou might ask:\n* Who can be covered?\n* Which waiting periods apply?\n* How is a claim paid?",
  ],
  [
    "EN",
    "Our [Care page](/care) has links to funeral cover and repatriation providers. I cannot give personal insurance advice.\n\nYou might ask:\n* Who can be covered?\n* Which waiting periods apply?\n* How is a claim paid?",
  ],
  [
    "EN",
    "A funeral director can arrange the transport and the papers. The steps depend on whether he died in Zimbabwe or abroad. Please confirm the current fees with the official source.",
  ],
  [
    "EN",
    "You do not have to decide anything today. Take all the time you need. Let me know if you would like me to explain the next steps.",
  ],
  ["EN", "Was he covered by medical aid?"],
  [
    "DE",
    "Melden Sie den Todesfall beim Standesamt. Sie brauchen den Totenschein und seinen Ausweis.\n\nFolgende Fragen sind sinnvoll:\n* Wer kann versichert werden?\n* Welche Wartezeiten gelten?\n* Wie wird ein Anspruch ausgezahlt?",
  ],
  [
    "DE",
    "Ein Bestatter kann die Überführung organisieren. Nehmen Sie sich die Zeit, die Sie brauchen. Sagen Sie mir, wenn Sie etwas brauchen.",
  ],
  ["DE", "Wer kann in den Vertrag aufgenommen werden?"],
  ["EN", "It may be worth checking whether your father had any insurance."],
  [
    "EN",
    "Check if your father had any existing funeral cover, and if so, contact the provider to inquire about the claims process.",
  ],
  [
    "EN",
    "Check whether he was covered, including through a relative, an employer or a burial society, and ask that provider how to claim before you pay for anything.",
  ],
  [
    "DE",
    "Prüfen Sie auch, ob Ihr Vater bereits eine Sterbegeldversicherung hatte.",
  ],
  [
    "DE",
    "Prüfen Sie zuerst, ob er abgesichert war, etwa durch eine eigene Police, über Verwandte, den Arbeitgeber oder einen Bestattungsverein.",
  ],
];
describe("hospitals and questions for others after a death", () => {
  const isOver = (language: string, answer: string) => {
    const { start, next } = CHATS[language];
    const messages = said(start);
    return [
      isOverAfterDeath(messages, answer),
      isOverAfterDeath([
        ...messages,
        { role: "assistant", content: answer },
        { role: "user", content: next },
      ]),
    ];
  };
  it.each(ANSWER_SENDS_TO_HELP)("keeps the line (%s): %s", (language, answer) =>
    expect(isOver(language, answer)).toEqual([false, false])
  );
  it.each(ANSWER_ASKS_NOTHING)("needs no line (%s): %s", (language, answer) =>
    expect(isOver(language, answer)).toEqual([true, true])
  );
  // "There" is the hospital, and he may still be on the way.
  it.each([
    "He didn't make it there. What do we do now?",
    "He did not make it there.",
    "He couldn't make it there. How do we bring his body home?",
  ])("keeps the line: %s", text =>
    expect(isOverAfterDeath(said([...CHATS.EN.start.slice(0, 2), text]))).toBe(
      false
    )
  );
});
