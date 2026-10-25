import auditoriumImage from "@assets/generated_images/robot-auditorium-ceremony.png";

export function CeremonyArtwork() {
  return (
    <figure className="ceremony" data-testid="auth-ceremony">
      <div className="ceremony-heading">
        <span className="ceremony-label"><span /> A FUTURE WORTH WORKING TOWARD</span>
        <h2>Learning,<br /><i>made visible.</i></h2>
      </div>
      <div className="ceremony-image-wrap">
        <img
          className="ceremony-image"
          src={auditoriumImage}
          alt="A graduate robot receives a medal from its mentor on stage as a colorful robot audience watches."
        />
      </div>
      <figcaption className="ceremony-caption">
        <span className="caption-mark" aria-hidden="true" />
        <span>A vision for learning—not a formal assessment or certificate.</span>
      </figcaption>
    </figure>
  );
}
