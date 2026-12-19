import { FORM_HARNESS } from "../harness";

/**
 * The fixtures the fields group's scenarios mount — Field, Input, Textarea, InputNumber, InputOTP,
 * FileUpload and FormValidation — by name, and exactly what each must render. Messages and the
 * names of a component's own buttons ("Clear input", "Show password", "Increment", "Digit 1",
 * "Remove photo.png", "Fill in this field.", "Enter an email address.", "There are 2 problems") are Core's English strings,
 * which every runtime renders by default.
 */
export const fieldsFixtureContracts = {
  field:
    'Three fields, each a label, its control and what the field adds. (1) A required field "Username": its label "Username" (the required mark is hidden from assistive technology), a text input, and the description "Letters and digits only."; after it, a button "Check" that, when the input holds fewer than 3 characters, gives the field the error "Use at least 3 characters.", and otherwise removes its error. (2) A field "Email" whose owner gives it the error "Enter a valid email." from the start, with a text input holding "me@". (3) A disabled field "Plan" with a text input. Each control is named by its label.',
  "field-composite":
    'Three fields whose controls are not native form controls, each a label and its control, the control named by nothing but its field\'s label (no `aria-label` and no `label` of its own). In order: (1) a field "Volume" holding a slider of one thumb at 40; (2) a field "Due date" holding a date picker with no date chosen, showing its default placeholder; (3) a field "Role" holding a select with the placeholder "Pick one…" and the options "Designer" and "Developer" (last, so that its open list lies over nothing else).',
  "field-entry":
    'Two fields whose controls are typed into and are not one native form control, each a label and its control, the control named by nothing but its field\'s label (no `aria-label` of its own). In order: (1) a field "Verification code" holding a numeric one-time code of four slots, empty; (2) a field "City" whose owner gives it the error "Choose a city from the list." from the start, holding a combobox with the options "Berlin" and "Paris" (last, so that its open list lies over nothing else).',
  "field-control":
    'One field "Email" whose owner gives it the error "Required" from the start, holding, in order: its label "Email"; its control, a plain native text input written inside the field\'s control part (FieldControl), which wires it to the field; and its description "Your work address.".',
  input: `Inside ${FORM_HARNESS}. Five text inputs, each named by its label: "Search" (clearable, \`name="q"\`, empty); "Password" (\`type="password"\`, with a reveal toggle, \`name="password"\`, empty); "Headline" (\`maxlength\` 20, showing its character count, \`name="headline"\`, empty); "Account" (read-only, clearable, \`name="account"\`, holding "ada-42"); and "Coupon" (disabled, \`name="coupon"\`, holding "SAVE10").`,
  textarea: `Inside ${FORM_HARNESS}. Three textareas, each named by its label: "Comment" (\`maxlength\` 140, showing its character count, \`name="comment"\`, empty); "Notes" (read-only, \`name="notes"\`, holding "Fixed"); "Archive" (disabled, \`name="archive"\`, empty).`,
  "text-native-attributes":
    'Two text controls, each named by `aria-label`, limited the way each runtime writes the native attributes (Vue and Svelte take the plain HTML `maxlength` and `readonly` as they stand; React and the elements have no other spelling than `maxLength` and `readOnly`): an input "Zip" that is read-only and has a limit of 5 characters, holding "12345"; a textarea "Bio" with a limit of 40 characters, empty.',
  "input-number": `Inside ${FORM_HARNESS}. One number input named "Quantity" (by \`aria-label\`): minimum 1, maximum 50, step 1, starting at 2, \`name="quantity"\`, with its increment and decrement buttons.`,
  "input-affixes":
    'One text input named "Price" (by `aria-label`), empty, with the prefix "$" and the suffix "USD" (each the content of its slot).',
  "named-on-the-component":
    'Controls named and described only by ARIA attributes written on the component itself, as on any element, with no label of their own (and, on the elements, no native control written inside `<wui-x>`). In order: a text input named "Email" (`aria-label`); the text "Home city" (a span, id `named-city`) and the text "As on your passport." (a span, id `named-hint`); a text input with `aria-labelledby="named-city"` and `aria-describedby="named-hint"`; a textarea named "Bio" and a search input named "Find" (each by `aria-label`); a checkbox labelled "Newsletter" (its `label`) named "Subscribe to the newsletter" and a switch labelled "Wi-Fi" named "Wi-Fi on this device" (each by `aria-label`, which names it over its label, and keeps its label a target); and a button named "Close" (`aria-label`) with no content.',
  "named-on-a-composite":
    'Composite controls named only by an `aria-label` written on the component itself, with no `label` of their own; each name belongs to the control inside that has the role, and nothing around it carries it again. In order: a slider of one thumb at 40 named "Volume"; a range slider with thumbs at 20 and 80 named "Price" (so its thumbs are "Price minimum" and "Price maximum"); a file upload named "Receipts", none chosen.',
  "input-number-affixes":
    'One number input named "Price" (by `aria-label`), starting at 0, its locale `en`, with the prefix "$" and the suffix "USD" (each the content of its slot), and its increment and decrement buttons.',
  "input-number-disabled":
    'One disabled number input named "Guests" (by `aria-label`), holding 3, minimum 1, maximum 10, with its increment and decrement buttons.',
  "input-otp": `Inside ${FORM_HARNESS}. One numeric one-time code of six slots, named "Verification code" (by \`aria-label\`), empty, \`name="code"\`.`,
  "input-otp-disabled":
    'One disabled numeric one-time code of four slots, named "PIN" (by `aria-label`), holding "12".',
  "input-otp-replaced-handler":
    'One numeric one-time code of four slots, named "PIN" (by `aria-label`), empty, whose `onComplete` is one of two handlers the page holds: "first" at first, "second" once the button "Replace handler" (after the code) is pressed — replaced as the page\'s state changes, the code staying mounted. After the button, a list named "Completed", empty at first: each completion adds an item reading the handler\'s name, a colon and the code ("second: 1234").',
  "file-upload": `Inside ${FORM_HARNESS}. A file upload whose drop zone is named "Attachments" (its label), with the hint "Images or PDF, up to 1 MB": it takes several files (\`multiple\`), accepts \`image/*,.pdf\`, at most 1 MB (1048576 bytes) a file and 2 files in all, \`name="attachments"\`, none chosen at first.`,
  "file-upload-disabled":
    'A disabled file upload whose drop zone is named "Attachments" (its label), accepting any file, none chosen.',
  "form-validation":
    'A form that validates itself, named "Sign up" (by `aria-label`), checking fields first on submit, with its error summary at the top (hidden until a submit fails) and its status region. Inside it, two fields, each named by its label and showing the error the form finds for it: "Name" (`name="name"`, `required`) and "Email" (`name="email"`, `type="email"`, `required`), both empty; then a submit button "Sign up" and a reset button "Clear" (`type="reset"`). The messages are the platform constraints\' own, worded by Core\'s strings. After the form, a status (role "status") named "Result" (by `aria-label`), reading "Not sent" until a submit passes, then "Sent: " and each value the form submitted as `name=value`, in the form\'s order, joined with ", ".',
} as const satisfies Record<string, string>;

export type FieldsFixtureName = keyof typeof fieldsFixtureContracts;
