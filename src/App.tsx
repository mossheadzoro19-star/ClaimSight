import { Desk } from "./components/Desk";
import { Footer, HowItWorks, Intro, ProjectNotes, TopBar } from "./components/Sections";

export default function App() {
  return (
    <>
      <a className="skip" href="#try">Skip to the claim desk</a>
      <div className="wrap">
        <TopBar />
        <main>
          <Intro />
          <Desk />
          <HowItWorks />
          <ProjectNotes />
        </main>
        <Footer />
      </div>
    </>
  );
}
