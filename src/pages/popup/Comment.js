import React, { useEffect, useState } from 'react';
import Base64 from 'base-64';
import { Link, Navigate, json, useLocation, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import '../../assets/css/comment.css';

import Person from '../../assets/images/person.jpeg';

const Comment = (props) => {

    const navigate = useNavigate();

    var ACCESS_TOKEN = getCookie('access_token');

    function getCookie(key) {

        let result = null;
        let cookie = document.cookie.split(';');

        cookie.some(function (item) {
            item = item.replace(' ', '');

            let dic = item.split('=');

            if (key === dic[0]) {
                result = dic[1];
                return true;
            }
            return false;
        });
        return result;
    }

    // 2024-07-17 : base64로 로그인 정보 꺼내오기
    // 2024-07-18 : 토큰이 없다면 서버에서 예외터지도록 변경
    let payload;
    let loginUser;

    if (ACCESS_TOKEN != null) {
        payload = ACCESS_TOKEN.substring(ACCESS_TOKEN.indexOf('.') + 1, ACCESS_TOKEN.lastIndexOf('.'));
        loginUser = JSON.parse(Base64.decode(payload));
    }

    function deleteCookie(key) {
        document.cookie = key + '=; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
    }

    const [story, setStory] = useState([]);

    const commentSubmit = () => {

        const commentInput = document.getElementById(`storyCommentInput_${story.imageId}`);

        let commentObject = {
            content: commentInput.value,
            imageId: story.imageId,
            userId: loginUser.id
        };

        if (commentObject.content === "") {
            alert("댓글을 작성해주세요.");
            commentInput.focus();
            return;
        }

        console.log(commentObject);

        axios.post(`http://127.0.0.1:8080/api/comments`,
            JSON.stringify(commentObject),
            {
                headers: {
                    'Content-Type': 'application/json; charset=UTF-8',
                    'Authorization': 'Bearer ' + ACCESS_TOKEN
                }
            }).then(function (res) {
                console.log(res);

                let comment = res.data.data;

                // [추가] 댓글 HTML 생성
                let content =
                    `<div class="commentSection__comment__left">` +
                    `<div class="commentSection__comment__img">` +
                    `<img src="${comment.profileImageUrl === null ? Person : `/profileImg/${comment.profileImageUrl}`}" alt="">` +
                    `<p class="commentSection__comment__nickname">${comment.username}</p>` +
                    `<p>${comment.content}</p>` +
                    `</div>` +
                    `</div>` +
                    `<div class="commentSection__comment__right">` +
                    `<button><i class="far fa-heart"></i></button>` +
                    `<p>0</p>` +
                    `${comment.userId === loginUser.id ?
                        `<button><i id="deleteCommentBtn_${comment.commentId}" class="fas fa-times"></i></button>`
                        : ''
                    }` +
                    `</div>`;

                let newComment = document.createElement('div');
                newComment.innerHTML = content;
                newComment.setAttribute("class", "commentSection__comment");
                newComment.setAttribute("id", `storyCommentItem_${comment.commentId}`);

                // [추가] 모달 댓글 영역에 추가
                let commentListArea = document.querySelector('.commentSection__comments');
                commentListArea.appendChild(newComment);

                // [추가] 댓글 입력창 초기화
                commentInput.value = "";

            }).catch(function (res) {
                console.log(res);

                if (res.code === "ERR_NETWORK") {
                    console.log("서버와의 연결이 되어 있지 않습니다.");
                    return false;
                }

                if (res.response.status === 400 || res.response.status === 401 || res.response.status === 403) {

                    alert(res.response.data.message);
                    deleteCookie('access_token');
                    navigate("/signin");
                    return;
                }
            })

    };

    useEffect(() => {

        const storyId = Number(props.storyId);

        if (!props.storyId) return;

        const getStory = async () => {

            axios.get(`http://127.0.0.1:8080/api/images/s/story/${storyId}`,
                {
                    headers: {
                        'Content-Type': 'application/json; charset=UTF-8',
                        'Authorization': 'Bearer ' + ACCESS_TOKEN
                    }
                }
            ).then(function (res) {
                console.log(res);

                setStory(res.data.data);

            }).catch(function (res) {
                console.log(res);

                if (res.code === "ERR_NETWORK") {
                    alert("서버와의 연결이 되어있지 않습니다.");
                    navigate("/signin");
                    return false;

                }

                if (res.response.status === 400 || res.response.status === 401 || res.response.status === 403) {
                    // 2024-03-28 : alert가 두번씩 호출됨 고민해봐야함 : index.js에서 문제됨
                    alert(res.response.data.message);

                    // 2024-04-12 : 무슨 이유인지 GET 방식에서는 403일때 서버에서 쿠키 삭제가 안되어 클라이언트 단에서 직접 삭제
                    deleteCookie('access_token');
                    navigate("/signin");
                    return;
                }
            })
        }

        getStory();

    }, [props.storyId]);
    // 2026-12-12 : 여기 진행중, 댓글 ui 조정해야될듯.
    return (
        <div className='commentSection'>
            <div className="commentSection__modalDialog">
                <div className="commentSection__modalContent">
                    {/* 왼쪽 영역 : 게시물 이미지(시작) */}
                    <div className="commentSection__left">
                        {/* 모달이 열리고 이미지 데이터가 준비됐을 때 렌더링 */}
                        {props.isCommentOpen && story.storyImageUrl !== undefined && (
                            <img
                                src={story.storyImageUrl === null
                                    ? Person
                                    : `/storyImg/${story.storyImageUrl}`}
                                alt=''
                            />
                        )}
                    </div>
                    {/* 왼쪽 영역 : 게시물 이미지(끝) */}
                    {/* 오른쪽 영역 : 댓글(시작) */}
                    <div className="commentSection__right">

                        <div className='commentSection__modalHeader'>
                            <h1>댓글</h1>
                            <button className='closeCommentModal'>
                                <i className='fas fa-times'></i>
                            </button>
                        </div>
                        <div className='commentSection__modalBody'>
                            <div className='commentSection__comments'>

                                {story.comments?.map((comment, index) => (
                                    <div
                                        key={comment.commentId}
                                        className='commentSection__comment'
                                        id={`storyCommentItem_${comment.commentId}`}
                                    >
                                        <div className='commentSection__comment__left'>
                                            <div className='commentSection__comment__img'>
                                                <img src={story.profileImageUrl === null ? Person : `/profileImg/${story.profileImageUrl}`} alt='' />

                                                <p className='commentSection__comment__nickname'>
                                                    {comment.username}
                                                </p>

                                                <p>{comment.content}</p>

                                            </div>
                                        </div>

                                        <div className='commentSection__comment__right'>
                                            <button>
                                                <i className='far fa-heart'></i>
                                            </button>
                                            <p>0</p>

                                            {story.comments[index].userId === loginUser.id ?
                                                <button><i id={`deleteCommentBtn_${comment.commentId}`} className="fas fa-times"></i></button>

                                                :
                                                ''
                                            }
                                        </div>
                                    </div>
                                ))}

                            </div>
                        </div>

                        <div className='commentSection__modalFooter'>
                            <div className="sl__item__input">
                                <input type="text" placeholder="댓글 달기..." id={`storyCommentInput_${story.imageId}`} />
                                <button id={`commentBtn_${story.imageId}`} onClick={commentSubmit}>게시</button>
                            </div>
                        </div>
                    </div>
                    {/* 오른쪽 영역 : 댓글(끝) */}

                </div>
            </div>
        </div>
    );
};

export default Comment;

/**
 * ** 나중에
 <div className='commentSection__comment__reply'>
                                                <button className='commentSection__comment__recomment'>
                                                    대댓글
                                                </button>
                                                <button className='commentSection__comment__translation'>
                                                    번역보기
                                                </button>
                                            </div>

                                            <div className='commentSection__comment__see_comment'>
                                                <button>
                                                    <span className='commentSection__comment__showComment'>
                                                        댓글 더보기
                                                    </span>
                                                    <span className='commentSection__comment__hideComment'>
                                                        댓글 숨기기
                                                    </span>
                                                </button>
                                            </div>

 */