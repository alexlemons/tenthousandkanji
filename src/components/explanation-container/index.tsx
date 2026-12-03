import { useContext } from "react";
import type { z } from "zod";
import { Cell } from "../cell";
import { Tts } from "../tts";
import { ResponsiveContext, RootContext } from "../../context";
import { hasKanjiData } from "../../characters";
import { parseMarkedText } from "../../utils";
import { CELL_SIZE_REM } from "../../types";
import type { ExplanationParagraphSchema, JapaneseTextSchema } from "../../schemas/kanji.schema";
import classes from "./index.module.css";

type ExplanationParagraph = z.infer<typeof ExplanationParagraphSchema>;
type JapaneseText = z.infer<typeof JapaneseTextSchema>;

export const ExplanationContainer = () => {
  const { selectedKanji } = useContext(RootContext);
  const { explanationColumns } = useContext(ResponsiveContext);
  return (
    <div 
      className={classes.root}
      style={{ width: `${explanationColumns * CELL_SIZE_REM}rem` }}
    >
      {selectedKanji ? <Explanation /> : <About />}
    </div>
  );
}

const About = () => {
  return (
    <div className={classes.about}>
      <h1>漢字ノート</h1>
    </div>
  );
}

const Explanation = () => {
  const { selectedKanji, setSelectedKanji, selectedKanjiResult } = useContext(RootContext);

  if (!selectedKanjiResult) {
    return null;
  }

  if (!selectedKanjiResult.success) {
    return <p className={classes.error}>The explanation for {selectedKanji} is not available.</p>;
  }

  const { kanji, explanation, relatedCharacters } = selectedKanjiResult.data;

  return (
    <> 
      <h2>{kanji}</h2>

        <div>
          {explanation.map((paragraph, i) => (
            <Paragraph key={i} paragraph={paragraph} />
          ))}
        </div>

        <div className={classes.related}>
          {/* <h3>Related Kanji:</h3> */}
          {relatedCharacters.map((kanji) => (
            <Cell
              disabled={!hasKanjiData(kanji)}
              character={kanji}
              className={classes.relatedCharacterCell}
              key={kanji}
              onClick={setSelectedKanji}
            />
          ))}
        </div>
    </>
  );
}

const Paragraph = ({ paragraph }: { paragraph: ExplanationParagraph }) => {
  return (
    <section className={classes.paragraph}>
      <p className={classes.text}>
        <ExplanationText text={paragraph.text} />
      </p>
      {paragraph.examples.map((example, i) => (
        <Example key={i} content={example} />
      ))}
    </section>
  );
}

// Shows the explanation text with the phrases in braces highlighted.
const ExplanationText = ({ text }: { text: string }) => {
  const segments = parseMarkedText(text);

  // The schema checks the braces when the data loads, so a failure is not expected here.
  if (!segments.success) {
    return text;
  }

  return segments.data.map((segment, i) =>
    segment.marked ? (
      <span key={i} className={classes.term}>{segment.text}</span>
    ) : (
      segment.text
    )
  );
}

// Shows a word or a sentence: the text with its reading annotations, then the translation.
const Example = ({ content }: { content: JapaneseText }) => {
  return (
    <div className={classes.example}>
      <Tts text={content.text}>
        {content.parts.map((part, i) =>
          part.readingAnnotation ? (
            <ruby key={i} className={classes.exampleRuby}>
              <span className={classes.exampleText}>{part.text}</span>
              <rp>(</rp>
              <rt>{part.readingAnnotation}</rt>
              <rp>)</rp>
            </ruby>
          ) : (
            <span key={i} className={classes.exampleText}>{part.text}</span>
          )
        )}
      </Tts>
      <div className={classes.exampleTranslation}>{content.translation}</div>
    </div>
  );
}
