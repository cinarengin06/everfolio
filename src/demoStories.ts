import { localize as l } from "./languages";
import type { Moment } from "./auth";

export type DemoStory = Moment & {
  photo: number;
  topic: string;
  note: string;
  quote: string;
};
export function demoStories(tr: boolean): DemoStory[] {
  const common = { student_id: "sample", status: "published", link: null };
  return [
    {
      id: "bike",
      photo: require("../assets/demo/bike.png"),
      category: "memory",
      topic: l("Çocukluk", "Childhood"),
      event_date: "2017-05-14",
      grade: "5",
      title: l("Baba, bırakabilirsin!", "Dad, you can let go!"),
      description: l(
        "Parkın sonundaki çeşmeye kadar pedal çevirdi. Döndüğünde babası çok gerideydi. O an, bisikleti tek başına sürdüğünü fark etti.",
        "He pedalled all the way to the fountain. When he turned around, Dad was far behind. That was when he realised he was riding on his own.",
      ),
      quote: l("Meğer ben çoktan gidiyormuşum!", "I was already doing it!"),
      note: l(
        "O gün söylediği bir cümleyi fotoğrafın yanına yaz. Yıllar sonra o anı kendi sözleriyle hatırlasın.",
        "Keep the words they said alongside the photo. Years later, they can hear the story in their own voice.",
      ),
      tags: [l("İlkler", "Firsts"), l("Cesaret", "Courage")],
    },
    {
      id: "music",
      photo: require("../assets/demo/music.png"),
      category: "activity",
      topic: l("Sanat", "Arts"),
      event_date: "2021-06-09",
      grade: "3",
      title: l("İlk alkış", "First applause"),
      description: l(
        "Piyano resitalinde ikinci satıra gelince durdu. Öğretmenine baktı, derin bir nefes aldı ve parçayı baştan sona çaldı. Eve dönünce bir kez daha dinlemek istedi.",
        "He stopped on the second line of his piano recital, took a breath and played the whole piece again. At home he asked to hear it once more.",
      ),
      quote: l(
        "Kalbim piyanodan daha hızlı çalıyordu.",
        "My heart was playing faster than the piano.",
      ),
      note: l(
        "İlk provanın ses kaydını ve konser videosunu aynı anıda sakla. Bir yıl sonra birlikte dinleyin.",
        "Keep the first rehearsal recording and concert video together. Listen again a year later.",
      ),
      tags: [l("Piyano", "Piano"), l("Sahne", "Performance")],
    },
    {
      id: "nature",
      photo: require("../assets/demo/nature.png"),
      category: "project",
      topic: l("Doğa", "Nature"),
      event_date: "2023-04-23",
      grade: "5",
      title: l("Dedemle aynı boyda bir ağaç", "A tree as tall as Grandpa"),
      description: l(
        "Dedesiyle diktikleri çamın boyunu ilk gün bir iple ölçtüler. Deniz, her 23 Nisan’da aynı noktadan fotoğraf çekmeye karar verdi.",
        "They measured the new pine with a piece of string. Deniz decided to take a photo from the very same spot every April 23.",
      ),
      quote: l(
        "Dede, sence önce hangimiz seni geçeriz?",
        "Grandpa, which one of us will grow taller than you first?",
      ),
      note: l(
        "Her yıl aynı etiketi kullan. Aile albümündeki fotoğraflar zamanla bir doğa gözlem projesine dönüşebilir.",
        "Use the same tag every year. Family photographs can grow into a nature observation project.",
      ),
      tags: [l("Aile", "Family"), l("Gözlem", "Observation")],
    },
    {
      id: "tennis",
      photo: require("../assets/demo/tennis.png"),
      category: "achievement",
      topic: l("Spor", "Sport"),
      event_date: "2024-06-02",
      grade: "6",
      title: l("İlk tenis kupam", "My first tennis trophy"),
      description: l(
        "12 yaş turnuvasında ilk seti 4–6 kaybetti. Molada defterindeki tek cümleyi okudu: ‘Sadece sıradaki top.’ İkinci seti 6–3, maç tie-break’ini 10–8 kazandı.",
        "He lost the first set 4–6 in the under-12 final. At the break he read one line in his notebook: “Just the next point.” He won the next set 6–3 and the match tie-break 10–8.",
      ),
      quote: l(
        "Son top yere düşünce önce annemi aradım.",
        "When the last ball landed, I looked for Mum.",
      ),
      note: l(
        "Kupa fotoğrafını, maç sonucunu ve antrenörün notunu bir araya getir. Spor portfolyosunda gelişimi de görünsün.",
        "Bring the trophy photo, final score and coach’s note together in a sports portfolio.",
      ),
      tags: [l("Tenis", "Tennis"), l("Şampiyonluk", "Champion")],
    },
    {
      id: "exam",
      photo: require("../assets/demo/exam.png"),
      category: "certificate",
      topic: l("Akademik", "Academics"),
      event_date: "2025-03-12",
      grade: "7",
      title: l("Matematikte 19 doğru", "19 right answers in maths"),
      description: l(
        "İlk denemede 20 sorudan 13’ünü doğru yaptı. Altı hafta boyunca her pazar yanlış çözdüğü iki soruyu yeniden denedi. Bu kez yalnızca bir soruyu kaçırdı.",
        "He got 13 out of 20 on his first practice test. Every Sunday for six weeks he tried two missed questions again. This time he missed only one.",
      ),
      quote: l(
        "O bir soruyu yarın kendim çözeceğim.",
        "Tomorrow I’ll solve that last one myself.",
      ),
      note: l(
        "Sonuç belgesini PDF olarak ekle. Sınavları sınıfa göre filtreleyip hangi çalışma yönteminin işe yaradığını hatırla.",
        "Attach the results PDF. Filter by grade to look back at which study habits helped.",
      ),
      tags: [l("Matematik", "Maths"), l("Deneme", "Practice test")],
    },
    {
      id: "garden",
      photo: require("./demo-photos/6.jpg"),
      category: "activity",
      topic: l("Gönüllülük", "Volunteering"),
      event_date: "2025-05-17",
      grade: "7",
      title: l(
        "Mahalle bahçesinde ilk hasat",
        "Our first community garden harvest",
      ),
      description: l(
        "Üç arkadaş okul çıkışı mahalle bahçesine uğradı. Kuruyan fideler için sulama çizelgesi yaptılar. İlk topladıkları marulları komşularıyla paylaştılar.",
        "Three friends stopped by the community garden after school. They made a watering schedule for the wilting seedlings and shared their first lettuces with neighbours.",
      ),
      quote: l("Bu sıra bizim ekipten.", "Our team grew this row."),
      note: l(
        "Ortak işlerde kimin ne yaptığını ve neyin değiştiğini yaz.",
        "Record each person's contribution and what changed.",
      ),
      tags: [l("Gönüllülük", "Volunteering"), l("Bahçe", "Garden")],
    },
    {
      id: "watercolor",
      photo: require("./demo-photos/3.jpg"),
      category: "project",
      topic: l("Sanat", "Arts"),
      event_date: "2023-10-14",
      grade: "5",
      title: l("Bir sonbahar paleti", "An autumn palette"),
      description: l(
        "Deniz eve topladığı yaprakları getirdi. Bir yapraktaki yeşili ve turuncuyu yakalamak için aynı kâğıtta beş karışım denedi. En sevdiği üç tonu eskiz defterine yapıştırdı.",
        "Deniz brought home a handful of leaves. To match the green and orange on one leaf, he tried five mixes and kept his favourite three in his sketchbook.",
      ),
      quote: l(
        "Turuncunun içinde meğer yeşil de varmış.",
        "There was green hiding in the orange.",
      ),
      note: l(
        "Bitmiş resmin yanında renk denemelerini de sakla.",
        "Save the colour studies alongside the finished picture.",
      ),
      tags: [l("Suluboya", "Watercolour"), l("Renk", "Colour")],
    },
    {
      id: "robot",
      photo: require("../assets/demo/robot.png"),
      category: "certificate",
      topic: "STEM",
      event_date: "2026-02-21",
      grade: "8",
      title: l(
        "Beştepe FTC katılım sertifikası",
        "Beştepe FTC participation certificate",
      ),
      description: l(
        "Deniz, Beştepe robotik takımında robotun toplama mekanizmasını tasarladı. İlk turda parça sıkışınca takım arkadaşlarıyla silindirlerin aralığını değiştirdi. İkinci turda robot beş parçayı art arda topladı.",
        "Deniz designed the intake for the Beştepe robotics team. After a jam in the first round, the team adjusted the gap between the rollers. In round two the robot collected five pieces in a row.",
      ),
      quote: l(
        "Bizim çizdiğimiz bir şey gerçekten hareket etti.",
        "Something we drew actually moved.",
      ),
      note: l(
        "Okul başvurusu için sertifikanın yanına çocuğunun ekipteki görevini, denediği çözümü ve sonucu ekle.",
        "For a school application, add their role, the solution they tried and what happened alongside the certificate.",
      ),
      tags: ["FTC", l("Robotik", "Robotics"), l("Takım çalışması", "Teamwork")],
    },
  ]
    .sort((a, b) => a.event_date.localeCompare(b.event_date))
    .map((row) => ({
      ...common,
      ...row,
      grade: row.id === "bike" ? l("5 yaş", "Age 5") : row.grade,
      school_year: row.event_date.slice(0, 4),
    }));
}
