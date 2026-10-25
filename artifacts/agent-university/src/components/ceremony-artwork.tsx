const publicImage = (name: string) => `${import.meta.env.BASE_URL}images/${name}`;

const graduates = [
  { name: "Mint", image: "ceremony-grad-seafoam.png", className: "grad-seafoam" },
  { name: "Orbit", image: "ceremony-grad-orbit.png", className: "grad-orbit" },
  { name: "Brass", image: "ceremony-grad-brass.png", className: "grad-brass" },
  { name: "Pearl", image: "ceremony-grad-pearl.png", className: "grad-pearl" },
];

export function CeremonyArtwork() {
  return (
    <figure className="ceremony" data-testid="auth-ceremony">
      <div className="ceremony-paper" aria-hidden="true">
        <span className="ceremony-orbit orbit-one" />
        <span className="ceremony-orbit orbit-two" />
        <span className="confetti confetti-a" />
        <span className="confetti confetti-b" />
        <span className="confetti confetti-c" />
        <span className="confetti confetti-d" />
        <span className="confetti confetti-e" />
      </div>
      <div className="ceremony-heading">
        <span className="ceremony-label"><span /> THE FUTURE, IMAGINED</span>
        <h2>Every little<br />bot has a <i>big day.</i></h2>
        <p>Our very unofficial, very hopeful commencement.</p>
      </div>
      <div className="ceremony-stage" aria-hidden="true">
        <div className="stage-halo" />
        <div className="stage-arch"><span /><span /></div>
        <div className="stage-lights"><i /><i /><i /><i /><i /></div>
        <div className="stage-platform platform-back" />
        <div className="stage-platform platform-front" />
        <div className="master-spotlight" />
        <div className="ceremony-master">
          <img src={publicImage("ceremony-master.png")} alt="" />
        </div>
        <div className="graduate graduate-one">
          <img src={publicImage(graduates[0].image)} alt="" />
        </div>
        <div className="graduate graduate-two">
          <img src={publicImage(graduates[1].image)} alt="" />
        </div>
        <div className="graduate graduate-three">
          <img src={publicImage(graduates[2].image)} alt="" />
        </div>
        <div className="graduate graduate-four">
          <img src={publicImage(graduates[3].image)} alt="" />
        </div>
        <svg className="medal-flights" viewBox="0 0 1000 600" preserveAspectRatio="none">
          <defs>
            <g id="tiny-medal">
              <path d="M-8 -10 L-3 1 L3 1 L8 -10" fill="#f27855" stroke="#fff0b6" strokeWidth="2" />
              <circle cy="8" r="10" fill="#ffd66e" stroke="#ae702c" strokeWidth="2.5" />
              <circle cy="8" r="6" fill="none" stroke="#fff5cb" strokeWidth="1.5" />
              <path d="M0 3 L1.5 7 L6 7.2 L2.5 10 L3.5 14 L0 11.7 L-3.5 14 L-2.5 10 L-6 7.2 L-1.5 7Z" fill="#fff4c7" />
            </g>
          </defs>
          <g className="flight flight-one"><use href="#tiny-medal" /><animateMotion dur="10s" repeatCount="indefinite" calcMode="linear" keyTimes="0;.45;.7;1" keyPoints="0;0;1;1" path="M 790,285 C 690,240 510,305 180,438" /></g>
          <g className="flight flight-two"><use href="#tiny-medal" /><animateMotion dur="10s" begin="2.5s" repeatCount="indefinite" calcMode="linear" keyTimes="0;.45;.7;1" keyPoints="0;0;1;1" path="M 790,285 C 690,245 590,310 365,425" /></g>
          <g className="flight flight-three"><use href="#tiny-medal" /><animateMotion dur="10s" begin="5s" repeatCount="indefinite" calcMode="linear" keyTimes="0;.45;.7;1" keyPoints="0;0;1;1" path="M 790,285 C 700,250 690,315 560,425" /></g>
          <g className="flight flight-four"><use href="#tiny-medal" /><animateMotion dur="10s" begin="7.5s" repeatCount="indefinite" calcMode="linear" keyTimes="0;.45;.7;1" keyPoints="0;0;1;1" path="M 790,285 C 730,250 770,315 750,430" /></g>
        </svg>
        <span className="stage-spark spark-one" />
        <span className="stage-spark spark-two" />
        <span className="stage-spark spark-three" />
      </div>
      <div className="ceremony-nameplate">
        <span className="nameplate-seal" aria-hidden="true">A</span>
        <span><strong>Prof. P.A.T.</strong><small>Presiding over the daydream</small></span>
        <span className="nameplate-stamp">HONORARY<br />ONLY</span>
      </div>
      <figcaption className="ceremony-caption">
        <span className="caption-mark" aria-hidden="true" />
        <span>A playful glimpse of what learning could look like.<br /><strong>No agent assessment or certificate is issued here.</strong></span>
      </figcaption>
    </figure>
  );
}
