import ts from "typescript-eslint"
export default ts.config({ignores:['node_modules','dist','.local','output','playwright-report','test-results']},...ts.configs.recommended,{rules:{'@typescript-eslint/no-unused-vars':['error',{argsIgnorePattern:'^_',varsIgnorePattern:'^_'}]}})
