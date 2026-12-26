export const langs = { en: "English", hi: "हिन्दी", kn: "ಕನ್ನಡ", ta: "தமிழ்" };
export type Lang = keyof typeof langs;
const rows = `home|Home|होम|ಮುಖಪುಟ|முகப்பு
journey|My journey|मेरी यात्रा|ನನ್ನ ಪಯಣ|என் பயணம்
community|Community|समुदाय|ಸಮುದಾಯ|சமூகம்
earn|My earnings|मेरी कमाई|ನನ್ನ ಗಳಿಕೆ|என் வருமானம்
tag|it's never too late to begin again.|नई शुरुआत के लिए कभी देर नहीं होती।|ಮತ್ತೆ ಆರಂಭಿಸಲು ಎಂದೂ ತಡವಿಲ್ಲ.|மீண்டும் தொடங்கத் தாமதமில்லை.
hello|Namaste!|नमस्ते!|ನಮಸ್ಕಾರ!|வணக்கம்!
welcome|Welcome back!|फिर से स्वागत है!|ಮತ್ತೆ ಸ್ವಾಗತ!|மீண்டும் வரவேற்கிறோம்!
ask|What would you love to try?|आप क्या आज़माना चाहेंगी?|ಏನು ಪ್ರಯತ್ನಿಸಲು ಇಷ್ಟ?|எதை முயன்று பார்க்க விரும்புகிறீர்கள்?
intro|Tell me what you enjoy, what you already know or what you’d like to learn.|बताइए, आपको क्या पसंद है, क्या आता है या क्या सीखना चाहेंगी?|ನಿಮಗೆ ಏನು ಇಷ್ಟ, ಏನು ಗೊತ್ತು ಅಥವಾ ಏನು ಕಲಿಯಲು ಬಯಸುತ್ತೀರಿ?|உங்களுக்கு எது பிடிக்கும், என்ன தெரியும் அல்லது என்ன கற்க விரும்புகிறீர்கள்?
speak|Talk to punar|पुनर् से बोलें|ಪುನರ್ ಜೊತೆ ಮಾತಾಡಿ|புனருடன் பேசுங்கள்
type|Type instead|लिखकर बताएं|ಬರೆದು ತಿಳಿಸಿ|தட்டச்சு செய்க
explore|Explore a passion|अपनी रुचि खोजें|ಆಸಕ್ತಿ ಹುಡುಕಿ|ஆர்வத்தைக் கண்டறியுங்கள்
start|Start this journey|शुरू करें|ಆರಂಭಿಸಿ|தொடங்குங்கள்
begin|Beginner|शुरुआती|ಆರಂಭಿಕ|தொடக்க நிலை
min|min|मिनट|ನಿಮಿಷ|நிமிடம்
more|Next|आगे|ಮುಂದೆ|அடுத்து
details|How much time each day, what budget, and what’s your goal?|रोज़ कितना समय, कितना बजट और क्या लक्ष्य है?|ದಿನಕ್ಕೆ ಎಷ್ಟು ಸಮಯ, ಬಜೆಟ್ ಮತ್ತು ಗುರಿ ಏನು?|தினமும் எவ்வளவு நேரம், செலவுத் திட்டம், இலக்கு என்ன?
example|20 min, ₹300, for fun or to earn|20 मिनट, ₹300, शौक या कमाई|20 ನಿಮಿಷ, ₹300, ಖುಷಿ ಅಥವಾ ಗಳಿಕೆ|20 நிமிடம், ₹300, மகிழ்ச்சி அல்லது வருமானம்
find|Show my options|सुझाव देखें|ಆಯ್ಕೆಗಳನ್ನು ನೋಡಿ|விருப்பங்கள்
edit|Change answers|जवाब बदलें|ಉತ್ತರ ಬದಲಿಸಿ|பதிலை மாற்று
offline|Starter guide · Voice and AI are unavailable. Type to match three starter projects by interest.|शुरुआती गाइड · आवाज़ और AI उपलब्ध नहीं हैं। तीन विकल्पों में रुचि मिलाने के लिए लिखें।|ಆರಂಭಿಕ ಮಾರ್ಗದರ್ಶಿ · ಧ್ವನಿ ಮತ್ತು AI ಲಭ್ಯವಿಲ್ಲ. ಮೂರು ಯೋಜನೆಗಳಲ್ಲಿ ಆಸಕ್ತಿ ಹುಡುಕಲು ಬರೆಯಿರಿ.|தொடக்க வழிகாட்டி · குரல் மற்றும் AI கிடைக்கவில்லை. மூன்று திட்டங்களில் ஆர்வத்தைப் பொருத்த எழுதுங்கள்.
record|Recording · Stop|रिकॉर्ड हो रहा है · रोकें|ರೆಕಾರ್ಡಿಂಗ್ · ನಿಲ್ಲಿಸಿ|பதிவாகிறது · நிறுத்து
wait|One moment…|एक क्षण…|ಒಂದು ಕ್ಷಣ…|ஒரு நிமிடம்…
error|Couldn’t connect. Please type or try again.|कनेक्शन नहीं हुआ। लिखें या फिर कोशिश करें।|ಸಂಪರ್ಕ ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಬರೆಯಿರಿ ಅಥವಾ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.|இணைக்க முடியவில்லை. எழுதுங்கள் அல்லது மீண்டும் முயலுங்கள்.
saveErr|Changes not saved. Try again.|बदलाव सहेजे नहीं गए। फिर कोशिश करें।|ಉಳಿಸಲಾಗಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.|சேமிக்கவில்லை. மீண்டும் முயலுங்கள்.
listen|Listen|सुनें|ಕೇಳಿ|கேளுங்கள்
close|Close|बंद करें|ಮುಚ್ಚಿ|மூடு
learn|Learn|सीखें|ಕಲಿಯಿರಿ|கற்க
shop|Shop|सामग्री|ಸಾಮಗ್ರಿ|பொருட்கள்
create|Create|बनाएं|ರಚಿಸಿ|உருவாக்கு
sell|Earn|कमाएं|ಗಳಿಸಿ|சம்பாதிக்க
next|Up next|अगला कदम|ಮುಂದಿನ ಹೆಜ್ಜೆ|அடுத்த படி
done|Completed|पूरा हुआ|ಪೂರ್ಣಗೊಂಡಿದೆ|முடிந்தது
search|Search YouTube|YouTube पर खोजें|YouTube ಹುಡುಕಿ|YouTube தேடல்
save|Save|सहेजें|ಉಳಿಸಿ|சேமி
saved|Saved lessons|सहेजे पाठ|ಉಳಿಸಿದ ಪಾಠಗಳು|சேமித்த பாடங்கள்
remove|Remove|हटाएं|ತೆಗೆದುಹಾಕಿ|நீக்கு
need|Needed|चाहिए|ಬೇಕು|தேவை
own|Already own|पास है|ಈಗಾಗಲೇ ಇದೆ|உள்ளது
bought|Purchased|खरीदा|ಖರೀದಿಸಿದೆ|வாங்கியது
optional|Optional|वैकल्पिक|ಐಚ್ಛಿಕ|விருப்பம்
essential|Essential|ज़रूरी|ಅಗತ್ಯ|அவசியம்
help|Ask about this step|इस कदम पर सवाल पूछें|ಈ ಹಂತದ ಕುರಿತು ಕೇಳಿ|இந்தப் படியைப் பற்றி கேளுங்கள்
replace|Replace your current project and checklist?|मौजूदा प्रोजेक्ट और सूची बदलें?|ಈಗಿನ ಯೋಜನೆ ಮತ್ತು ಪಟ್ಟಿ ಬದಲಿಸುವುದೇ?|திட்டத்தையும் பட்டியலையும் மாற்றவா?
reset|Delete all my data|मेरा सारा डेटा मिटाएं|ನನ್ನ ಎಲ್ಲಾ ಮಾಹಿತಿ ಅಳಿಸಿ|எல்லா தரவையும் நீக்கு
group|Look for a local workshop. Check the organiser before sharing details.|स्थानीय कार्यशाला खोजें। जानकारी देने से पहले आयोजक की जाँच करें।|ಸ್ಥಳೀಯ ಕಾರ್ಯಾಗಾರ ಹುಡುಕಿ. ವಿವರ ಹಂಚುವ ಮೊದಲು ಆಯೋಜಕರನ್ನು ಪರಿಶೀಲಿಸಿ.|உள்ளூர் பயிற்சி தேடுங்கள். விவரங்களைப் பகிரும் முன் நடத்துபவரைச் சரிபாருங்கள்.
price|Price one piece · example ₹|एक वस्तु का दाम · उदाहरण ₹|ಒಂದರ ಬೆಲೆ · ಉದಾಹರಣೆ ₹|ஒரு பொருளின் விலை · உதாரணம் ₹
material|Materials|सामग्री|ಸಾಮಗ್ರಿ|பொருட்கள்
pack|Packaging|पैकिंग|ಪ್ಯಾಕಿಂಗ್|பொதி
labour|Your time|मेहनत|ಶ್ರಮ|உழைப்பு
amount|Selling price|बिक्री मूल्य|ಮಾರಾಟ ಬೆಲೆ|விற்பனை விலை
cost|Total cost|कुल लागत|ಒಟ್ಟು ವೆಚ್ಚ|மொத்த செலவு
margin|Price − cost, before other expenses|दाम − लागत, अन्य खर्चों से पहले|ಬೆಲೆ − ವೆಚ್ಚ, ಇತರ ಖರ್ಚಿನ ಮೊದಲು|விலை − செலவு, பிற செலவுகளுக்கு முன்
listing|Write a description|विवरण बनाएं|ವಿವರಣೆ ಬರೆಯಿರಿ|விளக்கம் எழுது
tip|Share a photo and price with a local group with permission. Confirm quantity and delivery before accepting an order. For food, check local safety and registration rules first.|अनुमति लेकर स्थानीय समूह में फोटो और दाम भेजें। पहले मात्रा और डिलीवरी तय करें। खाने के लिए सुरक्षा और पंजीकरण के नियम जाँचें।|ಅನುಮತಿ ಪಡೆದು ಸ್ಥಳೀಯ ಗುಂಪಿಗೆ ಚಿತ್ರ ಮತ್ತು ಬೆಲೆ ಕಳುಹಿಸಿ. ಪ್ರಮಾಣ ಮತ್ತು ವಿತರಣೆ ಖಚಿತಪಡಿಸಿ. ಆಹಾರಕ್ಕೆ ಸುರಕ್ಷತೆ ಮತ್ತು ನೋಂದಣಿ ನಿಯಮ ಪರಿಶೀಲಿಸಿ.|அனுமதியுடன் குழுவில் படம் மற்றும் விலை பகிருங்கள். அளவு, விநியோகத்தை உறுதி செய்யுங்கள். உணவுக்குப் பாதுகாப்பு மற்றும் பதிவு விதிகளைச் சரிபாருங்கள்.
ledger|My records|मेरा हिसाब|ನನ್ನ ಲೆಕ್ಕ|என் கணக்கு
sale|Sales|बिक्री|ಮಾರಾಟ|விற்பனை
expense|Expenses|खर्च|ಖರ್ಚು|செலவுகள்
balance|Sales − expenses|बिक्री − खर्च|ಮಾರಾಟ − ಖರ್ಚು|விற்பனை − செலவுகள்
note|Note|विवरण|ಟಿಪ್ಪಣಿ|குறிப்பு
money|Money basics|पैसों की समझ|ಹಣದ ಅರಿವು|பண அடிப்படைகள்
safe|Record every sale separately from household spending. Sales are revenue. Subtract all business costs to find profit. UPI transfers money between accounts. Never share a PIN or enter it to receive money. Check your own bank app, even if a buyer sends a screenshot.|हर बिक्री लिखें। घर के खर्च अलग रखें। बिक्री से आय होती है। सभी कारोबारी खर्च घटाकर मुनाफ़ा मिलता है। UPI से खातों के बीच पैसे जाते हैं। पैसे पाने के लिए PIN न डालें, न किसी को बताएं। स्क्रीनशॉट के बजाय अपने बैंक ऐप में जाँचें।|ಪ್ರತಿ ಮಾರಾಟ ದಾಖಲಿಸಿ. ಮನೆ ಖರ್ಚು ಪ್ರತ್ಯೇಕ ಇರಲಿ. ಮಾರಾಟದ ಆದಾಯದಿಂದ ಎಲ್ಲ ವ್ಯಾಪಾರ ವೆಚ್ಚ ಕಳೆದರೆ ಲಾಭ. UPI ಖಾತೆಗಳ ನಡುವೆ ಹಣ ಕಳುಹಿಸುತ್ತದೆ. ಹಣ ಪಡೆಯಲು PIN ಹಾಕಬೇಡಿ ಅಥವಾ ಹಂಚಬೇಡಿ. ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ನಂಬದೆ ಬ್ಯಾಂಕ್ ಆ್ಯಪ್ ನೋಡಿ.|ஒவ்வொரு விற்பனையையும் பதிவு செய்து வீட்டுச் செலவைத் தனியே வையுங்கள். வருவாயிலிருந்து தொழில் செலவுகளைக் கழித்தால் லாபம். UPI கணக்குகளிடையே பணம் அனுப்பும். பணம் பெற PIN இடவோ பகிரவோ வேண்டாம். படத்தை நம்பாமல் வங்கி செயலியில் பாருங்கள்.
privacy|Saved in this browser’s session. Voice and AI requests go to Sarvam. Avoid private details.|इस ब्राउज़र के सत्र में सहेजा गया। आवाज़ और AI के अनुरोध Sarvam को जाते हैं। निजी जानकारी न दें।|ಈ ಬ್ರೌಸರ್ ಸೆಷನ್‌ನಲ್ಲಿ ಉಳಿಯುತ್ತದೆ. ಧ್ವನಿ ಮತ್ತು AI ವಿನಂತಿಗಳು Sarvam ಗೆ ಹೋಗುತ್ತವೆ. ಖಾಸಗಿ ವಿವರ ಬೇಡ.|இந்த உலாவி அமர்வில் சேமிக்கப்படும். குரல், AI கோரிக்கைகள் Sarvam செல்கின்றன. தனிப்பட்ட விவரம் வேண்டாம்.`;
export function labels(lang: Lang): Record<string, string> {
  return Object.fromEntries(
    rows.split("\n").map((row) => {
      const [key, ...v] = row.split("|");
      return [key, v[Object.keys(langs).indexOf(lang)]];
    }),
  );
}
