# Intent
Generate me a bunny-tool scoped configuration. Voice Settings. which contain text to speech configuration utilizing browsers text-to-speech mechanism and can change voice. then implement text to speech on various bunny tools features. 

# Specification
- src\modules\bunny-tools: project
- src\modules\bunny-tools\src\modules\voice: text-to-speech configuration



# Plan
- In sidebar. under configuration - add voice. 
- voice feature has select that would select voice available in browser. then it has small input box with sample sentences then click play voice. if possible add manage audio speed and tone. 
- you can add stars for specified voices.
- then implement on some bunny tools feature
  - In Job Positing
    - The Interview Questions: Each Questions has text-to-speech icon button that can play interview questions. and pause it.
  - Music and Poem - add ways to text-to-speech outputed.
  - Article - add ways to text-to-speech article

# Rules
- makes user it only apply to bunny-tool scoped.
- Add utility functions that reads the configuration and reusable functions to speech. 
  this utility functions should omit markers such as #, and other ai output markers so he could read it plainly