import { fireEvent, render, screen } from "@testing-library/react";
import { MediaGallery } from "@/components/presentational/MediaGallery";

describe("MediaGallery", () => {
  it("returns null when no screenshots or videos are provided", () => {
    const { container } = render(
      <MediaGallery title="Hades" screenshots={[]} videos={[]} />,
    );

    expect(container.firstChild).toBeNull();
  });

  it("opens and closes the screenshot lightbox modal", () => {
    render(
      <MediaGallery
        title="Hades"
        screenshots={[
          "https://cdn/shot1.jpg",
          "https://cdn/shot2.jpg",
        ]}
        videos={[
          {
            name: "Launch Trailer",
            thumbnailUrl: "https://cdn/thumb.jpg",
            videoUrl: "https://cdn/trailer.mp4",
          },
        ]}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Ver captura 1 de Hades" }));
    expect(screen.getByRole("dialog", { name: "Visor de galería" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cerrar visor" }));
    expect(
      screen.queryByRole("dialog", { name: "Visor de galería" }),
    ).not.toBeInTheDocument();
  });
});
