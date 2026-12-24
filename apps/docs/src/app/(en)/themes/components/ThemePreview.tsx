import {
  Alert,
  AlertTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  Checkbox,
  Field,
  FieldDescription,
  FieldLabel,
  Heading,
  Input,
  Link,
  Switch,
  Text,
} from "@weiui/react";
import type { ThemesMessages } from "../../../../i18n/themes";

/**
 * What the preview shows: WeiUI's own components, unchanged, so the generated tokens are seen on
 * the surfaces, fills, borders, rings, radii, spacing and fonts they drive.
 */
export function ThemePreview({ t, guideHref }: { t: ThemesMessages; guideHref: string }) {
  return (
    <>
      <Card>
        <CardHeader>
          <Heading level={3}>{t.sampleTitle}</Heading>
        </CardHeader>
        <CardContent>
          <div className="wui-themes-preview__stack">
            <Text>{t.sampleBody}</Text>
            <div className="wui-themes-preview__row">
              <Badge>{t.badgeNew}</Badge>
              <Badge variant="soft" color="success">
                {t.badgeActive}
              </Badge>
              <Badge variant="soft" color="warning">
                {t.badgePending}
              </Badge>
              <Badge variant="outline" color="destructive">
                {t.badgeOverdue}
              </Badge>
            </div>
            <Field>
              <FieldLabel>{t.sampleEmail}</FieldLabel>
              <Input type="email" autoComplete="off" />
              <FieldDescription>{t.sampleEmailHelp}</FieldDescription>
            </Field>
            <Checkbox label={t.sampleNotify} defaultChecked />
            <Switch label={t.sampleSwitch} />
            <Link href={guideHref}>{t.sampleLink}</Link>
          </div>
        </CardContent>
        <CardFooter>
          <div className="wui-themes-preview__row">
            <Button>{t.samplePrimary}</Button>
            <Button variant="outline">{t.sampleSecondary}</Button>
            <Button variant="ghost">{t.sampleGhost}</Button>
            <Button color="destructive">{t.sampleDelete}</Button>
          </div>
        </CardFooter>
      </Card>
      <div className="wui-themes-preview__stack">
        <Alert color="success">
          <AlertTitle>{t.sampleSuccess}</AlertTitle>
        </Alert>
        <Alert color="warning">
          <AlertTitle>{t.sampleWarning}</AlertTitle>
        </Alert>
        <Alert color="destructive">
          <AlertTitle>{t.sampleError}</AlertTitle>
        </Alert>
      </div>
    </>
  );
}
