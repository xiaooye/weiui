import { render, screen } from "@testing-library/react";
import { formatFor } from "@weiui/core";
import { ar } from "@weiui/core/locales/ar";
import { zhCN } from "@weiui/core/locales/zh-CN";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Alert, Pagination, Spinner } from "../..";
import { useStrings, useWeiUI, WeiUIProvider } from "../WeiUIProvider";

function Group() {
  return <span>{useStrings("toast").strings.region}</span>;
}

function Probe() {
  const { locale, dir, strings, format } = useWeiUI();
  return (
    <span>{[locale, dir, strings.dialog.close, strings.rating.value(3, format)].join(" | ")}</span>
  );
}

describe("WeiUIProvider", () => {
  it("renders children", () => {
    render(
      <WeiUIProvider>
        <span>hello</span>
      </WeiUIProvider>,
    );
    expect(screen.getByText("hello")).toBeInTheDocument();
  });

  it("gives the English table outside any provider", () => {
    render(<Probe />);
    expect(screen.getByText("en-US | ltr | Close | 3 stars")).toBeInTheDocument();
  });

  it("takes partial overrides over the outer provider's, group by group", () => {
    render(
      <WeiUIProvider strings={{ dialog: { close: "Fermer" } }} locale="fr">
        <WeiUIProvider strings={{ rating: { value: (stars) => `${stars} étoiles` } }}>
          <Probe />
        </WeiUIProvider>
      </WeiUIProvider>,
    );
    expect(screen.getByText("fr | ltr | Fermer | 3 étoiles")).toBeInTheDocument();
  });

  it("takes a locale pack whole, its direction included", () => {
    render(
      <WeiUIProvider {...ar}>
        <Probe />
      </WeiUIProvider>,
    );
    expect(screen.getByText(/^ar \| rtl \|/)).toBeInTheDocument();
    render(
      <WeiUIProvider locale="he">
        <Probe />
      </WeiUIProvider>,
    );
    expect(screen.getByText(/^he \| rtl \| Close/)).toBeInTheDocument();
  });

  it("reaches the components' own text, Core's included, in the locale", () => {
    render(
      <WeiUIProvider {...zhCN}>
        <Pagination totalPages={3} page={1} onPageChange={() => {}} />
        <Alert dismissible>提示</Alert>
        <Spinner />
      </WeiUIProvider>,
    );
    expect(screen.getByRole("navigation")).toHaveAccessibleName(zhCN.strings.pagination.label);
    expect(screen.getByRole("button", { name: zhCN.strings.pagination.next })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: zhCN.strings.alert.dismiss })).toBeInTheDocument();
    expect(screen.getByRole("status", { name: zhCN.strings.spinner.label })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: zhCN.strings.pagination.page(2, formatFor("zh-CN")) }),
    ).toBeInTheDocument();
  });

  it("renders the same on the server", () => {
    expect(
      renderToString(
        <WeiUIProvider {...zhCN}>
          <Group />
        </WeiUIProvider>,
      ),
    ).toContain(zhCN.strings.toast.region);
  });
});
