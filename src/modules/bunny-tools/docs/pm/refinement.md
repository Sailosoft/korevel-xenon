&#x20;&#x20;

# Intent:

You are building new tools and enhancement to existing for bunny tools.&#x20;

New Features:

1. Article - it is article builder. It helps me generate build an article bu
2. WorldBuilder and Lore Building - It generates lore and world building. It also can generate maps with name. using canvas. ld
3. Extractor - Document has options to extract(Should expandable in options and code)
  - Summarizer
  - Timelime Extractor
  - ELI5 Jargon Translator
  - More 3 recommendations
4. Task Builder: build a task and what to do on given inquiry
5. Prompt Refiner: Interactive prompt refining.
6. App Editor: It build a code editor and right side the output. When writing a code. the output refinement should not overrite the whole code. it should get first 10 item matching and last 10 item matching then code to replace instead of replacing the whole code. 
also it should not sent the whole code. it should sent them seperate code UI, CSS and logic. the UI contains meta records of ID and purpose that logic be aware of. and logic contains the ui meta records of functionality, parameters, purose that UI would be aware of without passing the whole logic code. so it can pass the code seperately. then run them in isolated html iframe. 
7. Regex Generator - generate regex and explain buildindg of expression, log parsers, and text extraction rules.
8. Meeting Notes to Action Items 
9. Conversation Builder - build a conversation ai build up. 
  - fields
    - people. how many people discuss
    - topic.
    - conversation lengh - lenght of conversation
    - tone.

Enhancement: 

- Gamer - Add& additional outputfields where it generates an ai prompt. then has a redirect linked to    

  - \`<https://gemini.google.com/app?prompt=WPrompt> for that game with a generate a game in that prompt that append on the ai prompt before redirect to gemini prompt.
  - Add tips that it should add extension to make it work.     - - [Gemini URL Prompt - Chrome Web Store](https://chromewebstore.google.com/detail/gemini-url-prompt/kdbgjkfdooaiompgeckjbegnnccchmma)

- BrainStorm
  - in idea count. instead of input number make it slider
  - improve brainstorm base on this: src\modules\bunny-tools\docs\pm\brainstorm.md

- Architecture:
  - i like to have a selection of predefine tempmlate to choose from:
    - 10 templates. 
  - i like the beside "add field" add "adjust fields" a modal that only the title and draggable to adjust the fields efficiently.
  - make the refinement chat are floating bubble and it should update the existing output record. instead of generating conversation. that is the purpose of refinement chat. not a seperate chat but refining the output but retaining the version of the output chat. saving to library are also saved those versions and updating those versions.

- Diagram:
  - in diagram. add optional field to consider how complexity or how long would be the diagram.
  - add options processes. it identify how many process in the description and it build processed and each diagram.

- Job Poisting
  - Add fields either the content or using url
    - if indeed
      - scrape: data-testid="viewjob-main-content"
      - url: https://ph.indeed.com/
        - if url is viewjob
          - https://ph.indeed.com/viewjob?jk=b28e8739f405185d&from=shareddesktop_copy
          - get the info without scrape data-testid.
    - if jobstreet:
      - check if url is has pattern: https://ph.jobstreet.com/job/{number}
      - then get the information
  - if using url use that add button to scrape content to contents field.

- Consulationations
  - The modal when opening iframe. add height the modal hieght is too small
  - question to ask
    - add a button where it ai assisted answer the question
  - Add on output possible deseases or condition


# Specification:

Project - src\modules\bunny-tools



# Plan:
