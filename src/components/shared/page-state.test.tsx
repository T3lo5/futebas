import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmptyState, ErrorState } from "./page-state";

describe("PageState", () => {
  it("renderiza estado vazio com título e descrição", () => {
    render(<EmptyState title="Nada aqui" description="Crie o primeiro item." />);
    expect(screen.getByText("Nada aqui")).toBeInTheDocument();
    expect(screen.getByText("Crie o primeiro item.")).toBeInTheDocument();
  });

  it("renderiza estado de erro com alerta", () => {
    render(<ErrorState title="Falha" description="Tente novamente." />);
    expect(screen.getByRole("alert")).toHaveTextContent("Falha");
  });
});
