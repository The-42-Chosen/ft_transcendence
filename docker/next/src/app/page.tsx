import Cover from '@/components/commons/Cover';
import Footer from '@/components/commons/Footer';
import Header from '@/components/commons/Header';

export default function Home() {
  return (
    <main className="flex min-h-svh flex-col bg-(--color-bg-canvas) pb-0">
      <Header/>
      <Cover/>
      <Footer fixed={false}/>
    </main>
  );
}
