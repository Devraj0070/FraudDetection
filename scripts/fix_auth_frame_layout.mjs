import fs from 'fs';

let auth = fs.readFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', 'utf8');

// 1. Fix Titanium card in BrandPane so it doesn't restrict content width
auth = auth.replace(
  /TitaniumCardPreview card = new TitaniumCardPreview\(\);[\s\S]*?content\.add\(card\);/,
  `TitaniumCardPreview card = new TitaniumCardPreview();
            card.setPreferredSize(new Dimension(320, 190));

            JPanel cardRow = new JPanel(new FlowLayout(FlowLayout.LEFT, 0, 0));
            cardRow.setOpaque(false);
            cardRow.setMaximumSize(new Dimension(Integer.MAX_VALUE, 190));
            cardRow.setAlignmentX(Component.LEFT_ALIGNMENT);
            cardRow.add(card);
            content.add(cardRow);`
);

// 2. Center all form components uniformly with CENTER_ALIGNMENT
auth = auth.replace(
  'form.add(lblUser);',
  'lblUser.setAlignmentX(Component.CENTER_ALIGNMENT);\n        form.add(lblUser);'
);
auth = auth.replace(
  'form.add(txtLoginUsername);',
  'txtLoginUsername.setAlignmentX(Component.CENTER_ALIGNMENT);\n        form.add(txtLoginUsername);'
);
auth = auth.replace(
  'form.add(lblPass);',
  'lblPass.setAlignmentX(Component.CENTER_ALIGNMENT);\n        form.add(lblPass);'
);
auth = auth.replace(
  'passRow.setMaximumSize(new Dimension(Integer.MAX_VALUE, 38));',
  'passRow.setMaximumSize(new Dimension(Integer.MAX_VALUE, 38));\n        passRow.setAlignmentX(Component.CENTER_ALIGNMENT);'
);
auth = auth.replace(
  'form.add(btnLoginSubmit);',
  'btnLoginSubmit.setAlignmentX(Component.CENTER_ALIGNMENT);\n        form.add(btnLoginSubmit);'
);

auth = auth.replace(
  /JPanel switchWrapper = new JPanel\(new FlowLayout\(FlowLayout\.CENTER, 0, 0\)\);[\s\S]*?form\.add\(switchWrapper\);/,
  `lblSwitch.setAlignmentX(Component.CENTER_ALIGNMENT);
        form.add(lblSwitch);`
);

auth = auth.replace(
  'switcher.setMaximumSize(new Dimension(Integer.MAX_VALUE, 30));',
  'switcher.setMaximumSize(new Dimension(Integer.MAX_VALUE, 30));\n        switcher.setAlignmentX(Component.CENTER_ALIGNMENT);'
);

auth = auth.replace(
  'box.setMaximumSize(new Dimension(Integer.MAX_VALUE, 58));',
  'box.setMaximumSize(new Dimension(Integer.MAX_VALUE, 58));\n        box.setAlignmentX(Component.CENTER_ALIGNMENT);'
);

fs.writeFileSync('src/main/java/com/frauddetection/frauddetection/gui/AuthFrame.java', auth, 'utf8');
console.log('? AuthFrame.java layout and centering fixed.');
