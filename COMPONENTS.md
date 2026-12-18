# SJF-UI component scope

Office-focused Vue Vapor component library. All components use Material 3 roles,
Ordered Size, keyboard-friendly semantics, and the existing Form / Label and
Overlay foundations.

- Existing: Icon, Item, List, Input, Label, Form.
- General: Button, Badge, Avatar, Chip, Card, Divider, Space, Splitter, Scrollbar.
- Forms: Checkbox, Radio, Switch, Textarea, InputNumber, Select, Slider, DatePicker, TimePicker, Upload.
- Navigation: Breadcrumbs, Pagination, Steps, Router. Use List and Item for menus, trees and tabs.
- Data: Table, Descriptions, Collapse, Empty, Skeleton, Progress.
- Feedback: Alert, Popover, Tooltip, Dropdown, Dialog, Drawer, Snackbar.

Delivery: typed public exports and global registration, design notes per component,
interactive documentation for every component, responsive and both-theme checks,
meaningful model/interaction tests, and a production documentation build.

Boundaries: DatePicker / TimePicker initially use native accessible date/time
controls; Upload selects and validates local files and emits them, with no automatic
network transfer. Table virtualizes rows and columns, loads blocks on demand,
and emits edits for persistence. Back-end validation, storage and uploads belong to consumers.

See docs/verification.md for the tested interactions, automated checks and explicit limits.

The documentation catalog contains 42 entries, including Router. See the
[List guide](src/components/List/design.md) for keyboard and selection behavior.
