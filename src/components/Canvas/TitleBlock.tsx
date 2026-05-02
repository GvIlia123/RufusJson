import React from 'react';
import { DocumentMeta, NotationStatus } from '../../types';

const FRAME_PADDING = 12;
const HEADER_H = 80;
const FOOTER_H = 50;

const statusList: NotationStatus[] = ['WORKING', 'DRAFT', 'RECOMMENDED', 'PUBLICATION'];

interface Props {
  doc: DocumentMeta;
  width: number;
  height: number;
}

const TitleBlock: React.FC<Props> = ({ doc, width, height }) => {
  const fw = width;
  const fh = height;

  // Colors
  const border = '#2c2c2c';
  const textColor = '#1a1a1a';
  const bgColor = '#f5f0e8';
  const lineW = 1.5;

  // Header layout
  const col1W = 200; // USED AT / AUTHOR / PROJECT / NOTES
  const col2W = 200; // DATE / REV
  const col3W = 130; // Status checkboxes
  const col4W = 120; // READER / DATE
  const col5W = fw - col1W - col2W - col3W - col4W; // CONTEXT: TOP

  // Footer
  const footerNodeW = 120;
  const footerTitleW = fw - footerNodeW - 150;
  const footerNumW = 150;

  const fontSize = 9;
  const labelFont = 7;

  return (
    <g className="title-block" fontFamily="'Inter', Arial, sans-serif">
      {/* Background */}
      <rect x={0} y={0} width={fw} height={fh} fill={bgColor} />

      {/* === HEADER === */}
      {/* Outer border */}
      <rect x={0} y={0} width={fw} height={HEADER_H} fill={bgColor} stroke={border} strokeWidth={lineW} />

      {/* Col 1: USED AT + AUTHOR + PROJECT + NOTES */}
      <rect x={0} y={0} width={col1W} height={HEADER_H} fill="none" stroke={border} strokeWidth={lineW} />
      <text x={4} y={10} fontSize={labelFont} fill="#666">USED AT:</text>
      <line x1={0} x2={col1W} y1={14} y2={14} stroke={border} strokeWidth={0.5} />
      <text x={4} y={23} fontSize={fontSize} fill={textColor} fontWeight="500">AUTHOR: {doc.author}</text>
      <text x={4} y={35} fontSize={fontSize} fill={textColor}>PROJECT: {doc.project}</text>
      <line x1={0} x2={col1W} y1={40} y2={40} stroke={border} strokeWidth={0.5} />
      <text x={4} y={52} fontSize={labelFont} fill="#666">NOTES:</text>
      <text x={4} y={65} fontSize={8} fill={textColor}>{doc.notes ?? '1 2 3 4 5 6 7 8 9 10'}</text>

      {/* Col 2: DATE / REV */}
      <rect x={col1W} y={0} width={col2W} height={HEADER_H} fill="none" stroke={border} strokeWidth={lineW} />
      <text x={col1W + 4} y={10} fontSize={labelFont} fill="#666">DATE:</text>
      <text x={col1W + 40} y={10} fontSize={fontSize} fill={textColor}>{doc.date}</text>
      <line x1={col1W} x2={col1W + col2W} y1={14} y2={14} stroke={border} strokeWidth={0.5} />
      <text x={col1W + 4} y={24} fontSize={labelFont} fill="#666">REV:</text>
      <text x={col1W + 40} y={24} fontSize={fontSize} fill={textColor}>{doc.rev ?? doc.date}</text>

      {/* Col 3: Status checkboxes */}
      <rect x={col1W + col2W} y={0} width={col3W} height={HEADER_H} fill="none" stroke={border} strokeWidth={lineW} />
      {statusList.map((s, i) => {
        const isActive = (doc.status ?? 'WORKING') === s;
        return (
          <g key={s}>
            <rect
              x={col1W + col2W + 4}
              y={4 + i * 18}
              width={10} height={10}
              fill={isActive ? '#2c2c2c' : bgColor}
              stroke={border} strokeWidth={lineW}
            />
            <text
              x={col1W + col2W + 18}
              y={13 + i * 18}
              fontSize={fontSize}
              fill={textColor}
              fontWeight={isActive ? '700' : '400'}
            >
              {s}
            </text>
          </g>
        );
      })}

      {/* Col 4: READER / DATE */}
      <rect x={col1W + col2W + col3W} y={0} width={col4W} height={HEADER_H} fill="none" stroke={border} strokeWidth={lineW} />
      <text x={col1W + col2W + col3W + 4} y={10} fontSize={labelFont} fill="#666">READER:</text>
      <text x={col1W + col2W + col3W + 4} y={22} fontSize={fontSize} fill={textColor}>{doc.reader ?? ''}</text>
      <line x1={col1W + col2W + col3W} x2={col1W + col2W + col3W + col4W} y1={26} y2={26} stroke={border} strokeWidth={0.5} />
      <text x={col1W + col2W + col3W + 4} y={36} fontSize={labelFont} fill="#666">DATE:</text>

      {/* Col 5: CONTEXT */}
      <rect x={col1W + col2W + col3W + col4W} y={0} width={col5W} height={HEADER_H} fill="none" stroke={border} strokeWidth={lineW} />
      <text x={col1W + col2W + col3W + col4W + 4} y={10} fontSize={labelFont} fill="#666">CONTEXT:</text>
      <text
        x={fw - col5W / 2}
        y={HEADER_H / 2 + 10}
        fontSize={28}
        fill={textColor}
        fontWeight="700"
        textAnchor="middle"
        dominantBaseline="middle"
      >
        {doc.node ?? 'TOP'}
      </text>

      {/* === DIAGRAM AREA BORDER === */}
      <rect
        x={0}
        y={HEADER_H}
        width={fw}
        height={fh - HEADER_H - FOOTER_H}
        fill="none"
        stroke={border}
        strokeWidth={lineW}
      />

      {/* === FOOTER === */}
      <rect x={0} y={fh - FOOTER_H} width={fw} height={FOOTER_H} fill={bgColor} stroke={border} strokeWidth={lineW} />
      {/* NODE cell */}
      <rect x={0} y={fh - FOOTER_H} width={footerNodeW} height={FOOTER_H} fill="none" stroke={border} strokeWidth={lineW} />
      <text x={4} y={fh - FOOTER_H + 10} fontSize={labelFont} fill="#666">NODE:</text>
      <text x={footerNodeW / 2} y={fh - FOOTER_H + 35} fontSize={20} fill={textColor} fontWeight="700" textAnchor="middle">
        {doc.node}
      </text>
      {/* TITLE cell */}
      <rect x={footerNodeW} y={fh - FOOTER_H} width={footerTitleW} height={FOOTER_H} fill="none" stroke={border} strokeWidth={lineW} />
      <text x={footerNodeW + 4} y={fh - FOOTER_H + 10} fontSize={labelFont} fill="#666">TITLE:</text>
      <text
        x={footerNodeW + footerTitleW / 2}
        y={fh - FOOTER_H + 32}
        fontSize={14}
        fill={textColor}
        fontWeight="600"
        textAnchor="middle"
      >
        {doc.title}
      </text>
      {/* NUMBER cell */}
      <rect x={footerNodeW + footerTitleW} y={fh - FOOTER_H} width={footerNumW} height={FOOTER_H} fill="none" stroke={border} strokeWidth={lineW} />
      <text x={footerNodeW + footerTitleW + 4} y={fh - FOOTER_H + 10} fontSize={labelFont} fill="#666">NUMBER:</text>
      <text x={footerNodeW + footerTitleW + 4} y={fh - FOOTER_H + 35} fontSize={12} fill={textColor}>
        {doc.number ?? ''}
      </text>
    </g>
  );
};

export default TitleBlock;
