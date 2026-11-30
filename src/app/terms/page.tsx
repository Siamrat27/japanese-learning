export const metadata = { title: "ข้อกำหนดการใช้งาน" };

export default function TermsPage() {
  return (
    <article className="container-x max-w-3xl space-y-5 py-12 leading-relaxed">
      <h1 className="text-3xl font-extrabold">ข้อกำหนดการใช้งาน</h1>
      <p className="text-sm text-muted">ปรับปรุงล่าสุด: 30 พฤศจิกายน 2569</p>

      <p>การใช้งาน Nihongo Go ถือว่าคุณยอมรับข้อกำหนดต่อไปนี้</p>
      <ul className="list-disc space-y-2 pl-6">
        <li>บริการนี้ให้ใช้เพื่อการเรียนภาษาญี่ปุ่น ปัจจุบันทุกคอร์สเรียนได้ฟรี</li>
        <li>ห้ามใช้บริการในทางที่ผิดกฎหมาย หรือพยายามเข้าถึงข้อมูลของผู้อื่น</li>
        <li>ผู้ดูแลระบบอาจระงับบัญชีที่ใช้งานไม่เหมาะสม</li>
        <li>เนื้อหาบทเรียนให้มาตามสภาพ เราพยายามให้ถูกต้องแต่ไม่รับประกันความถูกต้องทั้งหมด</li>
        <li>เราอาจปรับปรุงข้อกำหนดนี้ และจะแสดงวันที่ปรับปรุงล่าสุดไว้ในหน้านี้</li>
      </ul>
    </article>
  );
}
