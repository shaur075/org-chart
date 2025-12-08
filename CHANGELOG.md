# Changelog

## [1.55.0] - 2025-12-08

### Fixed
- **PPTX Export Layout**: Restored "Replica" layout. The PPTX export now maps 1:1 to the screen layout (1px = 1/96 inch), ensuring an exact visual match with no overlapping nodes or missing lines.
- **PPTX Slide Sizing**: Implemented dynamic slide sizing. The slide dimensions now automatically expand to fit the chart content, regardless of size, preventing scaling issues.
- **PPTX Avatars**: Changed avatar shape from oval to rounded rectangle to prevent corruption errors in some PowerPoint versions.
- **PPTX Fonts**: Adjusted font sizes (12pt Name, 9pt Role) to match the visual scale of the nodes on screen.
