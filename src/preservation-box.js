/**
 * Presentation only. Keep the management details wrapper, feedback, event
 * delegation and import safety controller in game.js. Export feedback has one
 * dedicated status node so the controller need not replace the open panel.
 * There is no user text / HTML input, state, file read or interactive artwork.
 */
export function saveProblemText(kind){
  if(kind==='full')return '空き容量が足りません。';
  if(kind==='denied')return 'ブラウザの保存が許可されていません。';
  if(kind==='blocked')return '端末に保存できません。';
  return '';
}

export function saveWarning(kind,temporary=false){
  if(!kind)return '';
  const recovered=kind==='recovered';
  const copy=recovered?'また保存できるよ。まだできていないことだけ、もう一度ためしてね。':
    saveProblemText(kind)+(temporary?'このタブを閉じると消えます。':'最後に保存できた庭を残せます。');
  return `<aside class="game-save-strip" data-save-state="${recovered?'recovered':temporary?'temporary':'failed'}"><span role="${recovered?'status':'alert'}">${copy}</span><button type="button" data-game-action="${recovered?'save-ack':'save-download'}">${recovered?'とじる':'書き出す'}</button><span data-save-result role="status"></span></aside>`;
}

export function renderPreservationBox(temporary=false) {
  return `<section class="game-preservation" aria-label="思い出の保管箱">
    <section class="game-preservation-card game-preservation-export" aria-label="今の物語をしまう">
      <button type="button" data-game-action="export">保存ファイルを書き出す</button>
      <p data-preservation-export-status role="status" class="game-small"></p>
      <p>${temporary===true?'このタブだけで遊べます。閉じる前にファイルに残してね。':'最後に保存できた庭を残します。未保存の変更は入りません。'}書き出しても時間は進みません。</p>
    </section>
    <section class="game-preservation-card game-preservation-restore" aria-label="直前の庭に戻る">
      <button type="button" data-game-action="restore-before-import">ファイルを読み込む前の庭に戻す</button>
      <p class="game-small">ファイルを読み込んだときの、前の庭が残っていれば戻せます。入れ替える前に確認できます。</p>
    </section>
    <section class="game-preservation-card game-preservation-import" aria-label="しまった物語をひらく">
      <p id="game-preservation-warning"><strong>読み込むと、今の庭と入れ替わります。</strong>先に今の保存を書き出してね。</p>
      <label class="game-import-label" for="game-import">保存ファイルを読み込む（今の庭と入れ替え）</label>
      <input id="game-import" type="file" accept="application/json,.json" aria-describedby="game-preservation-warning game-preservation-validation">
      <p id="game-preservation-validation" class="game-small">形式・版・血縁・人数を検査します。不正なファイルやキャンセルでは今の庭は変わりません。直前の庭を１件残し、次の読み込みや戻す操作で入れ替えます。</p>
    </section>
    <figure class="game-preservation-art">
      <img src="assets/preservation/preservation-box-B-v1.png" width="1312" height="1199" loading="lazy" alt="眠る白文鳥と花の彫刻、真鍮の金具、緑の内布を備えた陶器調の保管箱">
      <figcaption>思い出の保管箱</figcaption>
    </figure>
    <p class="game-small">${temporary===true?'':'この端末のこのブラウザに保存します。'}ほかの端末へは自動で同期しません。保存に失敗したら、リセットやブラウザのデータ削除をせず、まず書き出してください。ファイルを保管してから、ほかのタブを閉じて空き容量や保存設定を確認します。復旧には保存ファイルを読み込みます。以前の記録に戻り、その後の変更は合流しません。</p>
    <details class="game-preservation-legacy" data-game-details="preservation-legacy">
      <summary>古い記録を書き出す（更新前の保存）</summary>
      <p class="game-small">更新前の原本が残っているときだけ書き出せます。今の庭は変わりません。</p>
      <div class="game-preservation-legacy-actions">
        <button type="button" data-game-action="export-tour-migration">庭めぐり作品の追加前の保存を書き出す</button>
        <button type="button" data-game-action="export-ending-migration">エンディング記録更新前の保存を書き出す</button>
        <button type="button" data-game-action="export-care-migration">お世話ルール更新前の保存を書き出す</button>
        <button type="button" data-game-action="export-away-migration">留守の記録更新前の保存を書き出す</button>
        <button type="button" data-game-action="export-growth-migration">成長更新前の保存を書き出す</button>
        <button type="button" data-game-action="export-household-migration">Gold更新前の保存を書き出す</button>
        <button type="button" data-game-action="export-migration">時刻更新前の保存を書き出す</button>
      </div>
      <p data-preservation-legacy-status role="status" class="game-small"></p>
    </details>
    <div class="game-preservation-reset"><button type="button" id="game-reset-open" data-game-action="reset-state">リセットするものを選ぶ</button></div>
  </section>`;
}
