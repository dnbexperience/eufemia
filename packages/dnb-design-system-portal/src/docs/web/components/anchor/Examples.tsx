/**
 * UI lib Component Example
 *
 */

import ComponentBox from '../../../../shared/tags/ComponentBox'
import styled from '@emotion/styled'
import {
  Section,
  Anchor,
  CountryFlag,
  IconPrimary,
  H2,
  P,
} from '@dnb/eufemia/src'
import { Theme } from '@dnb/eufemia/src/shared'

const Wrapper = styled.div`
  [data-visual-test-wrapper] {
    margin: 0;
  }
`
const Example = styled.div`
  padding: 0.5rem 0;

  html[data-visual-test] & {
    padding: 0.25rem 0;
  }

  h2 {
    margin: 0 !important;
  }
`

export const AnchorBasicUse = () => (
  <Wrapper>
    <ComponentBox data-visual-test="anchor-basic">
      <P>
        This is a regular paragraph with a{' '}
        <Anchor href="https://dnb.no/">link to a website</Anchor> in the
        middle of some text.
      </P>
    </ComponentBox>
  </Wrapper>
)

export const AnchorExampleInSection = () => (
  <Wrapper>
    <ComponentBox data-visual-test="anchor-in-section">
      <Section innerSpace={{ block: 'large' }}>
        <Anchor
          className="dnb-anchor--no-underline"
          href="https://dnb.no/"
        >
          Anchor in Section without underline
        </Anchor>
      </Section>
    </ComponentBox>
  </Wrapper>
)

export const AnchorDarkSurfaceExample = () => (
  <Wrapper>
    <ComponentBox hideCode scope={{ Example }}>
      <Section
        surface="dark"
        innerSpace
        data-visual-test="anchor-surface-dark"
      >
        <Anchor href="/web/components/anchor/">Dark surface style</Anchor>
      </Section>
    </ComponentBox>
  </Wrapper>
)

export const AnchorExampleStates = () => (
  <Wrapper>
    <ComponentBox
      scope={{ Example }}
      data-visual-test="anchor-states"
      hideCode
    >
      <Example>
        <Anchor href="/web/components/anchor/">Default Style</Anchor>
      </Example>
      <Example>
        <Anchor
          href="/web/components/anchor/"
          className="dnb-anchor--hover"
        >
          Hover Style
        </Anchor>
      </Example>
      <Example>
        <Anchor
          href="/web/components/anchor/"
          className="dnb-anchor--active"
        >
          Active Style
        </Anchor>
      </Example>
      <Example>
        <Anchor
          href="/web/components/anchor/"
          className="dnb-anchor--focus"
        >
          Focus Style
        </Anchor>
      </Example>
    </ComponentBox>
  </Wrapper>
)

export const AnchorExampleHelperClasses = () => (
  <Wrapper>
    <ComponentBox hideCode scope={{ Example }}>
      <Example>
        <Anchor
          href="/web/components/anchor/"
          className="dnb-anchor--no-underline"
        >
          No underline
        </Anchor>
      </Example>
      <Example data-visual-test="anchor-no-icon">
        <Anchor
          target="_blank"
          href="/web/components/anchor/"
          className="dnb-anchor--no-icon"
        >
          Blank target without launch icon
        </Anchor>
      </Example>
      <Example data-visual-test="anchor-no-hover">
        <Anchor
          href="/web/components/anchor/"
          className="dnb-anchor--no-hover"
        >
          No hover
        </Anchor>
      </Example>
      <Example>
        <Anchor
          href="/web/components/anchor/"
          className="dnb-anchor--no-radius"
        >
          No border-radius
        </Anchor>
      </Example>
      <Example>
        <Anchor
          href="/web/components/anchor/"
          className="dnb-anchor--no-animation"
        >
          No animation
        </Anchor>
      </Example>
      <Example data-visual-test="anchor-no-style">
        <Anchor
          href="/web/components/anchor/"
          className="dnb-anchor--no-style"
        >
          Reset anchor style
        </Anchor>
      </Example>
      <Example>
        <button className="dnb-anchor">I'm a Button!</button>
      </Example>
      <Example data-visual-test="anchor-newline">
        <Anchor href="/web/components/anchor/">
          Newline <br />
          Newline
        </Anchor>
      </Example>
      <Example data-visual-test="anchor-skeleton">
        <Anchor skeleton href="/web/components/anchor/">
          Skeleton
        </Anchor>
      </Example>
    </ComponentBox>
  </Wrapper>
)

export const AnchorExampleDisabled = () => (
  <Wrapper>
    <ComponentBox data-visual-test="anchor-disabled">
      <Anchor
        href="/web/components/anchor/"
        disabled
        tooltip="This is disabled because ..."
      >
        Disabled link
      </Anchor>
    </ComponentBox>
  </Wrapper>
)

export const AnchorExampleHelperContrastVariations = () => (
  <Wrapper>
    <ComponentBox hideCode scope={{ Example }}>
      <Theme.Context surface="dark">
        <Example>
          <Section
            surface="dark"
            innerSpace
            data-visual-test="anchor-contrast-no-hover"
          >
            <Anchor
              href="/web/components/anchor/"
              className="dnb-anchor--no-hover"
            >
              Dark surface - no hover
            </Anchor>
          </Section>
        </Example>
        <Example>
          <Section
            surface="dark"
            innerSpace
            data-visual-test="anchor-contrast-no-radius"
          >
            <Anchor
              href="/web/components/anchor/"
              className="dnb-anchor--no-radius"
            >
              Dark surface - no radius
            </Anchor>
          </Section>
        </Example>
        <Example>
          <Section
            surface="dark"
            innerSpace
            data-visual-test="anchor-contrast-no-underline"
          >
            <Anchor
              href="/web/components/anchor/"
              className="dnb-anchor--no-underline"
            >
              Dark surface - no underline
            </Anchor>
          </Section>
        </Example>
        <Example>
          <Section
            surface="dark"
            innerSpace
            data-visual-test="anchor-contrast-no-underline-no-hover"
          >
            <Anchor
              href="/web/components/anchor/"
              className="dnb-anchor--no-underline dnb-anchor--no-hover"
            >
              Dark surface - no underline - no hover
            </Anchor>
          </Section>
        </Example>
        <Example>
          <Section
            surface="dark"
            innerSpace
            data-visual-test="anchor-contrast-no-underline-no-radius"
          >
            <Anchor
              href="/web/components/anchor/"
              className="dnb-anchor--no-underline dnb-anchor--no-radius"
            >
              Dark surface - no underline - no radius
            </Anchor>
          </Section>
        </Example>
      </Theme.Context>
    </ComponentBox>
  </Wrapper>
)
export const AnchorExampleIcons = () => (
  <Wrapper>
    <ComponentBox hideCode scope={{ Example }}>
      <Example data-visual-test="anchor-icon-right">
        <Anchor
          href="/web/components/anchor/"
          icon="arrow_right"
          iconPosition="right"
        >
          Anchor with icon right
        </Anchor>
      </Example>
      <Example data-visual-test="anchor-icon-left">
        <Anchor href="/web/components/anchor/" icon="chevron_right">
          Anchor with icon left
        </Anchor>
      </Example>
      <Example data-visual-test="anchor-icon-node">
        <Anchor
          href="/web/components/anchor/"
          icon={<IconPrimary icon="question" />}
        >
          Anchor with icon left using a html/react element
        </Anchor>
      </Example>
      <Example data-visual-test="anchor-paragraph">
        <P>
          A text paragraph with an{' '}
          <Anchor
            href="/web/components/anchor/"
            icon="bell"
            iconPosition="right"
            className="dnb-anchor--inline"
          >
            anchor with icon
          </Anchor>{' '}
          in it.
        </P>
      </Example>
    </ComponentBox>
  </Wrapper>
)

export const AnchorTargetBlank = () => (
  <Wrapper>
    <ComponentBox hideCode scope={{ Example }}>
      <Example data-visual-test="anchor-blank">
        <Anchor target="_blank" href="/web/components/anchor/">
          Blank target with https
        </Anchor>
      </Example>
      <Example>
        <Anchor
          target="_blank"
          href="/web/components/anchor/"
          icon="arrow_right"
          iconPosition="right"
        >
          Blank target with different launch icon
        </Anchor>
      </Example>
      <Example data-visual-test="anchor-blank-icon-left">
        <Anchor
          target="_blank"
          href="/web/components/anchor/"
          icon="bell"
          iconPosition="left"
        >
          Blank target with icon to the left
        </Anchor>
      </Example>
    </ComponentBox>
  </Wrapper>
)

export const AnchorProtocol = () => (
  <Wrapper>
    <ComponentBox
      hideCode
      scope={{ Example }}
      data-visual-test="anchor-protocol"
    >
      <Example>
        <Anchor target="_blank" href="mailto:john.doe@email.com">
          Send a mail to: john.doe@email.com
        </Anchor>
      </Example>
      <Example>
        <Anchor target="_blank" href="tel:12345678">
          Make a phone call to: 12345678
        </Anchor>
      </Example>
      <Example>
        <Anchor target="_blank" href="sms:12345678">
          Send an SMS to: 12345678
        </Anchor>
      </Example>
    </ComponentBox>
  </Wrapper>
)

export const AnchorExampleHeadings = () => (
  <Wrapper>
    <ComponentBox hideCode scope={{ Example }}>
      <Example data-visual-test="anchor-heading">
        <H2>
          <Anchor
            href="/web/components/anchor/"
            icon="bell"
            iconPosition="right"
          >
            Inside Headings
          </Anchor>{' '}
          H2
        </H2>
      </Example>
      <Example data-visual-test="anchor-heading-blank">
        <H2>
          <Anchor target="_blank" href="/web/components/anchor/">
            Blank target in headings
          </Anchor>{' '}
          H2
        </H2>
      </Example>
    </ComponentBox>
  </Wrapper>
)

const WidthMarkers = () => (
  <>
    {/* eslint-disable-next-line no-irregular-whitespace*/}
    |​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​|​
  </>
)
export const AnchorIconWordBreak = () => (
  <Wrapper>
    <ComponentBox hideCode scope={{ Example, WidthMarkers }}>
      <Example data-visual-test="anchor-icon-break">
        <P>
          Some space{' '}
          <Anchor
            href="/web/components/anchor/"
            icon="bell"
            className="dnb-anchor--inline"
          >
            wordAttachedToIcon longFinalWord
          </Anchor>{' '}
          <WidthMarkers />
        </P>

        <P>
          Some{' '}
          <Anchor
            href="/web/components/anchor/"
            icon="bell"
            iconPosition="right"
            className="dnb-anchor--inline"
          >
            space wordAttachedToIcon
          </Anchor>{' '}
          longFinalWord <WidthMarkers />
        </P>
      </Example>
    </ComponentBox>
  </Wrapper>
)

export const AnchorNoIconAndNoLaunchIcon = () => {
  return (
    <Wrapper>
      <ComponentBox hideCode scope={{ Example, CountryFlag }}>
        <Example data-visual-test="anchor-no-icon-prop">
          <Anchor href="/web/components/anchor/" noIcon icon="bell">
            Anchor without icon
          </Anchor>
          <Anchor
            href="/web/components/anchor/"
            noIcon
            icon={<CountryFlag iso="NO" />}
            left
          >
            Anchor without flag icon
          </Anchor>
        </Example>
        <Example data-visual-test="anchor-no-launch-icon-prop">
          <Anchor
            target="_blank"
            href="/web/components/anchor/"
            noLaunchIcon
          >
            Blank target without launch icon
          </Anchor>
        </Example>
      </ComponentBox>
    </Wrapper>
  )
}
